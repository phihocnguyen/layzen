# Filter lists

Layzen's blocking rules are made from these lists, downloaded on 2027-01-01.
`scripts/convert-filters.mjs` converts them at build time; the converted rules are
a modified version: element hiding and rules Chrome cannot express are left out,
and rules for whole domains are merged. The unmodified lists are in this folder of
the source code.

| File | Source | Authors | License used |
| --- | --- | --- | --- |
| `easylist.txt` | https://easylist.to/easylist/easylist.txt | The EasyList authors (https://easylist.to/) | GPL-3.0-or-later |
| `abpvn.txt` | https://raw.githubusercontent.com/abpvn/abpvn/master/filter/abpvn.txt | ABPVN (https://abpvn.com/) | GPL-3.0 |

The license text is in `GPL-3.0.txt`.

To update, download both files again, build, and release a new version.
