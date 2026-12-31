"""Convert the four local PDFs to page-addressable Markdown. See ../README.md."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import re
import pymupdf as pdf

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "markdown"
SOURCES = {
    "fecore": ("source/FECORE-experiment-description-Final-version.pdf", 121,
               "FECORE • Laser Level Experiments"),
    "tests": ("derived/FECORE_and_Great_Salt_Lake_Laser_Tests.pdf", 6,
              "Laser Tests • earlier edition"),
    "records": ("derived/FECORE_and_Utah_Laser_Field_Records.pdf", 15,
                "Field Records • second edition"),
    "review": ("derived/Lake_Laser_Evidence_Review.pdf", 4,
               "Lake Laser Evidence Review"),
}


def convert(key, filename, expected, title):
    src = ROOT / filename
    dest = OUT / key
    dest.mkdir(parents=True, exist_ok=True)
    digest = sha256(src.read_bytes()).hexdigest()
    parts = [f"# {title}", f"[PDF](../{filename}) · [Evidence notes](../README.md) · {expected} pages",
             f"SHA-256 \x60{digest}\x60",
             "Searchable page text follows the PDF. Use the full page image for layout, "
             "figures and symbols. Text inside photos is not part of the PDF text layer. "
             "Original claims, errors and units are preserved. See the evidence notes for corrections."]
    with pdf.open(src) as doc:
        assert len(doc) == expected
        links = photos = 0
        for number, page in enumerate(doc, 1):
            assert not page.first_annot and not page.first_widget
            parts.append(f"## Page {number}")
            photos += len(page.get_images())
            raw = page.get_text()
            ordered = page.get_text(sort=True)
            if Counter(''.join(ordered.split())) != Counter(''.join(raw.split())):
                print(key, number, "using original text order")
                ordered = raw
            body = '\n'.join(line.rstrip() for line in ordered.strip().splitlines())
            if body:
                parts.append("~~~text\n" + body + "\n~~~")
            else:
                parts.append("Image-only page. See the reproduction below.")
            if key == "fecore" and number in (20, 34, 45, 74, 112, 113, 118):
                parts.append("[Additional image notes and table transcriptions](../IMAGE_NOTES.md)")
            urls = []
            for item in page.get_links():
                if item['kind'] == pdf.LINK_GOTO:
                    n = item['page'] + 1
                    assert 1 <= n <= expected
                    urls.append(f"[Page {n}](#page-{n})")
                else:
                    url = item["uri"]
                    assert re.match(r'https?://', url)
                    urls.append(f"[Link {len(urls)+1}](<{url}>)")
            links += len(urls)
            if urls:
                parts.append(' · '.join(urls))
            name = f"{number:03}.png"
            pix = page.get_pixmap(dpi=108 if key == "fecore" else 144)
            target = dest / name
            target.write_bytes(pix.tobytes("png"))
            check = pdf.Pixmap(str(target))
            assert (check.width, check.height, check.digest) == (pix.width, pix.height, pix.digest)
            parts.append(f"![{title}, full page {number}]({key}/{name})")
        print(key, len(doc), photos, links, doc.embfile_names())
    (OUT / (key + ".md")).write_text("\n\n".join(parts) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    for slug, args in SOURCES.items():
        convert(slug, *args)
