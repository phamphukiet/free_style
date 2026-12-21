# -*- coding: utf-8 -*-
"""
Tự động đánh số + định dạng caption hình trong file Word.

- Hiện hộp thoại chọn file .docx
- Tìm các dòng mô tả dạng "Hình 2.1: ...." (hoặc "Hình 2.1 ....", nếu nằm ngay cạnh hình)
- Đánh lại số theo heading gần nhất phía trên: heading 3.2.1 -> "Hình 3.2.1: ..."
- Định dạng: Times New Roman, 13pt, căn giữa, style "Caption Hinh"
- (Tuỳ chọn) chèn sẵn Danh mục hình dưới dòng "DANH MỤC HÌNH"
- Lưu ra file mới: <tên file>_caption.docx (không ghi đè file gốc)

Cài thư viện:  pip install python-docx
"""

import os
import re
import sys
import tkinter as tk
from collections import Counter
from tkinter import filedialog, messagebox

from docx import Document
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor
from docx.text.paragraph import Paragraph

# ====================== CẤU HÌNH ======================
FONT_NAME = "Times New Roman"
FONT_SIZE = 13
CAPTION_STYLE = "Caption Hinh"   # style riêng, dùng để tạo mục lục hình
LABEL = "Hình"
MULTI_SEP = "-"                  # nhiều hình cùng 1 mục: 3.2.1-1, 3.2.1-2, ...
INSERT_TOC = True                # chèn Danh mục hình dưới dòng "DANH MỤC HÌNH"
TOC_HEADING_TEXT = "DANH MỤC HÌNH"
# =====================================================

# "Hình 2.1: Mô tả"  (có dấu : . - –)  -> luôn nhận
STRICT = re.compile(r"^\s*(?:Hình|Hinh|Figure)\s*\d+(?:[.\-–]\d+)*\s*[:.\-–]\s*(.*)$", re.I | re.S)
# "Hình 2.1 Mô tả" (không dấu) -> chỉ nhận nếu nằm ngay cạnh paragraph chứa hình
LOOSE = re.compile(r"^\s*(?:Hình|Hinh|Figure)\s*\d+(?:[.\-–]\d+)*\s+(.*)$", re.I | re.S)


# ---------------------------------------------------------------- tiện ích
def pick_file():
    root = tk.Tk()
    root.withdraw()
    root.attributes("-topmost", True)
    path = filedialog.askopenfilename(
        title="Chọn file Word cần đánh caption hình",
        filetypes=[("Word document", "*.docx")],
    )
    root.destroy()
    return path


def has_drawing(p):
    return bool(p._p.xpath(".//w:drawing | .//w:pict"))


def heading_level(p):
    """Trả về cấp heading (1..9) hoặc None."""
    st = p.style
    while st is not None:
        m = re.match(r"(?i)^(?:heading|tiêu đề)\s*(\d)$", (st.name or "").strip())
        if m:
            return int(m.group(1))
        v = st.element.xpath("./w:pPr/w:outlineLvl/@w:val")
        if v and int(v[0]) < 9:
            return int(v[0]) + 1
        st = st.base_style
    v = p._p.xpath("./w:pPr/w:outlineLvl/@w:val")
    if v and int(v[0]) < 9:
        return int(v[0]) + 1
    return None


def has_numpr(p):
    if p._p.xpath("./w:pPr/w:numPr"):
        return True
    st = p.style
    while st is not None:
        if st.element.xpath("./w:pPr/w:numPr"):
            return True
        st = st.base_style
    return False


def set_font(font, rpr):
    font.name = FONT_NAME
    font.size = Pt(FONT_SIZE)
    font.bold = False
    font.italic = False
    font.color.rgb = RGBColor(0, 0, 0)
    rfonts = rpr.get_or_add_rFonts()
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rfonts.set(qn(attr), FONT_NAME)


def ensure_caption_style(doc):
    try:
        st = doc.styles[CAPTION_STYLE]
    except KeyError:
        st = doc.styles.add_style(CAPTION_STYLE, WD_STYLE_TYPE.PARAGRAPH)
        try:
            st.base_style = doc.styles["Caption"]
        except KeyError:
            st.base_style = doc.styles["Normal"]
    st.quick_style = True
    set_font(st.font, st.element.get_or_add_rPr())
    pf = st.paragraph_format
    pf.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pf.space_before = Pt(6)
    pf.space_after = Pt(10)
    pf.line_spacing = 1.0
    pf.keep_with_next = False
    return st


def format_image_paragraph(p):
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.keep_with_next = True      # hình luôn đi cùng caption
    p.paragraph_format.line_spacing = 1.0         # tránh hình bị cắt do giãn dòng "Exactly"
    p.paragraph_format.first_line_indent = None


def write_caption(p, number, desc):
    """Viết lại nội dung caption (giữ nguyên hình nếu hình nằm cùng paragraph)."""
    keep_image = has_drawing(p)
    for child in list(p._p):
        if child.tag == qn("w:pPr"):
            continue
        if keep_image and child.xpath(".//w:drawing | .//w:pict"):
            continue
        p._p.remove(child)

    p.style = p.part.document.styles[CAPTION_STYLE]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = None
    p.paragraph_format.left_indent = None

    text = f"{LABEL} {number}: {desc}".rstrip(": ").strip() if desc else f"{LABEL} {number}"
    run = p.add_run()
    if keep_image:
        run.add_break()
    run.text = text
    set_font(run.font, run._r.get_or_add_rPr())


def add_toc_field(paragraph, instr):
    def mk_run():
        r = OxmlElement("w:r")
        rpr = OxmlElement("w:rPr")
        rf = OxmlElement("w:rFonts")
        for a in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
            rf.set(qn(a), FONT_NAME)
        rpr.append(rf)
        r.append(rpr)
        return r

    r1 = mk_run(); fc = OxmlElement("w:fldChar"); fc.set(qn("w:fldCharType"), "begin"); r1.append(fc)
    r2 = mk_run(); it = OxmlElement("w:instrText"); it.set(qn("xml:space"), "preserve"); it.text = f" {instr} "; r2.append(it)
    r3 = mk_run(); fc = OxmlElement("w:fldChar"); fc.set(qn("w:fldCharType"), "separate"); r3.append(fc)
    r4 = mk_run(); t = OxmlElement("w:t"); t.text = "Nhấn chuột phải vào đây -> Update Field để cập nhật danh mục hình"; r4.append(t)
    r5 = mk_run(); fc = OxmlElement("w:fldChar"); fc.set(qn("w:fldCharType"), "end"); r5.append(fc)
    for r in (r1, r2, r3, r4, r5):
        paragraph._p.append(r)


def insert_toc(doc):
    """Chèn Danh mục hình ngay dưới dòng 'DANH MỤC HÌNH' (nếu có)."""
    for p in doc.paragraphs:
        t = p.text.strip().upper()
        if t == TOC_HEADING_TEXT and len(t) < 40:
            nxt = p._p.getnext()
            if nxt is not None and nxt.xpath('.//w:instrText[contains(., "TOC")]'):
                return "Đã có sẵn mục lục dưới 'DANH MỤC HÌNH' -> chỉ cần Update Field."
            new_p = OxmlElement("w:p")
            p._p.addnext(new_p)
            para = Paragraph(new_p, p._parent)
            add_toc_field(para, f'TOC \\h \\z \\t "{CAPTION_STYLE},1"')
            return "Đã chèn Danh mục hình dưới dòng 'DANH MỤC HÌNH'."
    return ("Không thấy dòng 'DANH MỤC HÌNH' nên chưa chèn mục lục hình. "
            "Tự chèn: References > Insert Table of Figures > Options > Style: Caption Hinh.")


def enable_update_fields(doc):
    settings = doc.settings.element
    if not settings.xpath("./w:updateFields"):
        el = OxmlElement("w:updateFields")
        el.set(qn("w:val"), "true")
        settings.append(el)


# ---------------------------------------------------------------- xử lý chính
def process(path):
    doc = Document(path)
    ensure_caption_style(doc)

    counters = []          # bộ đếm heading tự động
    current = None         # số mục hiện tại, vd "3.2.1"
    prev_image = False
    entries = []           # (paragraph, mô tả, số mục)
    warnings = []
    n_images = 0

    for p_el in doc.element.body.iter(qn("w:p")):
        # bỏ qua paragraph nằm trong textbox
        if p_el.xpath("ancestor::w:txbxContent"):
            continue
        p = Paragraph(p_el, doc._body)
        text = p.text.strip()

        # ---- heading
        lvl = heading_level(p) if text else None
        if lvl:
            m = re.match(r"^\s*(\d+(?:\.\d+)*)\.?(?:\s|$)", text)
            m2 = re.match(r"(?i)^\s*(?:chương|chapter)\s+(\d+)", text)
            if m:
                parts = m.group(1).split(".")
                counters = [int(x) for x in parts]
                current = ".".join(parts)
            elif m2:
                counters = [int(m2.group(1))]
                current = m2.group(1)
            elif has_numpr(p):                      # heading đánh số tự động của Word
                counters = (counters + [0] * lvl)[:lvl]
                counters[lvl - 1] += 1
                current = ".".join(str(x) for x in counters)
            else:
                current = None                      # heading không có số (MỞ ĐẦU, KẾT LUẬN...)
            prev_image = False
            continue

        # ---- hình / caption
        is_img = has_drawing(p)
        if is_img:
            n_images += 1
            format_image_paragraph(p) if not text else None

        m = STRICT.match(text) if text else None
        if not m and text and (prev_image or is_img):
            m = LOOSE.match(text)
        if m:
            entries.append((p, m.group(1).strip(), current, text))

        if is_img:
            prev_image = True
        elif text:
            prev_image = False

    # ---- đánh số: nhiều hình cùng 1 mục -> thêm hậu tố -1, -2, ...
    cnt = Counter(num for _, _, num, _ in entries if num)
    idx = Counter()
    log = []
    for p, desc, num, old in entries:
        if not num:
            warnings.append(f"Bỏ qua (không có heading đánh số phía trên): {old[:60]}")
            continue
        if cnt[num] > 1:
            idx[num] += 1
            label_no = f"{num}{MULTI_SEP}{idx[num]}"
        else:
            label_no = num
        write_caption(p, label_no, desc)
        log.append(f"{LABEL} {label_no}: {desc}")

    msg_toc = ""
    if INSERT_TOC and log:
        msg_toc = insert_toc(doc)
    enable_update_fields(doc)

    stem, _ = os.path.splitext(path)
    out = stem + "_caption.docx"
    doc.save(out)
    return out, n_images, log, warnings, msg_toc


def main():
    path = pick_file()
    if not path:
        sys.exit(0)
    try:
        out, n_img, log, warns, toc_msg = process(path)
    except PermissionError:
        messagebox.showerror("Lỗi", "Không ghi được file. Hãy đóng file Word đang mở rồi chạy lại.")
        return
    except Exception as e:
        messagebox.showerror("Lỗi", f"{type(e).__name__}: {e}")
        raise

    summary = (f"Hoàn tất!\n\nSố hình tìm thấy: {n_img}\nSố caption đã đánh lại: {len(log)}\n"
               f"File mới: {out}\n")
    if toc_msg:
        summary += f"\n{toc_msg}\n"
    if warns:
        summary += "\nCảnh báo:\n" + "\n".join(warns[:10])
    summary += "\n\nMở file Word -> nhấn Yes để cập nhật field -> Danh mục hình sẽ hiện ra."
    print(summary)
    print("\n".join(log))
    messagebox.showinfo("Kết quả", summary)


if __name__ == "__main__":
    main()