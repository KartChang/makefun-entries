# Router Confession Entry

`main.py` writes one deadpan line to `entry.txt` in the output directory.

By default it writes to `/output`. Override the directory with `OUTPUT_DIR`:

```sh
OUTPUT_DIR=/tmp/out python3 main.py
cat /tmp/out/entry.txt
```

Requires Python 3, standard library only.
