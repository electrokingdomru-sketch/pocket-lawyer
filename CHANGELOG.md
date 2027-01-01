# Changelog

## 0.1.0-rc.1 · 2027-01-01

Initial candidate with a supplier playbook, exact text offsets, guided drafts, comparison, masking, fixed-point penalties, dated RU excerpts, a bilingual interface and standalone tests.

During development, an inflected payment verb was missed, general supply results outranked payment terms and inconsistent terms were not surfaced. Added matching, ranking and a separate conflict signal. Browser checks exposed an unintended file control and mobile overlay. The print test had hidden its own trigger by activating print CSS too early. It now validates the printed PDF content. See [results](docs/BENCH_RESULTS.md).
