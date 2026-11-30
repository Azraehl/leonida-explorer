"""Extract the embedded JPEG from the Leonida map PDF.

Usage: python3 -I tools/extract_map.py "<pdf path>" assets/leonida-map.jpg
"""
import pathlib
import re
import sys

pdf = pathlib.Path(sys.argv[1]).read_bytes()
out = pathlib.Path(sys.argv[2])

match = re.search(rb"/Subtype\s*/Image", pdf)
if not match:
    sys.exit("No image found in PDF")
start = pdf.index(b"stream", match.end())
start = pdf.index(b"\n", start) + 1
end = pdf.index(b"endstream", start)
data = pdf[start:end].rstrip(b"\r\n")
if data[:2] != b"\xff\xd8" or data[-2:] != b"\xff\xd9":
    sys.exit("Embedded image is not a complete JPEG")
out.parent.mkdir(parents=True, exist_ok=True)
out.write_bytes(data)
print(f"Wrote {out} ({len(data) / 1e6:.1f} MB)")
