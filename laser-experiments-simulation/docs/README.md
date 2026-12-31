# Laser experiment evidence

Start with [the 2016 exchanges and file checks](METABUNK_2016.md), then [the gap analysis and corrections](GAP_ANALYSIS.md) and [image notes](IMAGE_NOTES.md). This archive covers research only.

| Supplied file | Searchable copy | Status |
|---|---|---|
| [FECORE slides](source/FECORE-experiment-description-Final-version.pdf) | [121 pages](markdown/fecore.md) | Primary team report. SHA-256 matches the [hosted deck](https://walter.bislins.ch/blog/media/FECORE-experiment-description-Final-version.pdf). |
| [Laser Tests](derived/FECORE_and_Great_Salt_Lake_Laser_Tests.pdf) | [6 pages](markdown/tests.md) | Earlier analysis, superseded |
| [Field Records](derived/FECORE_and_Utah_Laser_Field_Records.pdf) | [15 pages](markdown/records.md) | Second edition |
| [Evidence Review](derived/Lake_Laser_Evidence_Review.pdf) | [4 pages](markdown/review.md) | Read with the corrections above |
| [Observations](derived/Laser_Observations.csv) and [stations](derived/Laser_Stations.kml) | [Check](tools/check.py) | Derived records, unchanged |

## Reproduction

From this directory run `python tools/check.py`. To regenerate the Markdown and page images run `python tools/convert.py`. The research environment used Python 3.14.4, PyMuPDF 2.3 with MuPDF 1.28.7 and GeographicLib 2.2.1. The [GeographicLib inverse and line calculations](https://geographiclib.sourceforge.io/html/python/code.html) use WGS84. Equations and definitions are on [Review p. 4](markdown/review.md#page-4).

Each conversion records its source hash and includes every page as a local PNG at 108 dpi for FECORE and 144 dpi for the other PDFs. All 146 saved pixel digests matched the renderings. The converter checks non-whitespace character counts against the text layer and preserves links. Contact sheets and selected full-size figures were checked visually. Five FECORE pages have no text layer. Use the images for layout, tiny labels and table columns. Original credentials metadata stays in the PDFs. External media remain links and require access.

## Optional forum files

The public CR2 and KMZ downloads are linked in [the forum report](METABUNK_2016.md#what-i-could-recover-directly) and excluded from Git. Verify the listed hashes before comparing. With Pillow 13, load each file using `exif = Image.Exif()`, `exif.load(path.read_bytes())` and `d = exif.get_ifd(34665)`. Read tags 36867 and 37521 for time, 37386 for focal length and compare 42033 for equality without publishing the serial. Read doc.kml inside the KMZ in longitude, latitude order and measure from Laser with the WGS84 inverse. The KMZ SHA-256 is `e61f3035f68a46e5e41225dd1f549ea5e373a73880372d6c680803cdc4d4aae4`.
