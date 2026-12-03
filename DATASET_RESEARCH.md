# Quote dataset licensing review

**Status:** No external quote corpus has been imported. The available sources do not establish sufficiently clear rights to redistribute their embedded quotations in FALIZ QUOTES. This note records the decision so the project does not treat an open dataset-container license as proof that every quoted work is cleared.

## Findings

### Quotebank — high volume, unresolved underlying-text rights

EPFL's Quotebank record describes 235 million unique speaker-attributed quotations extracted from 196 million English news articles. It identifies the dataset itself as CC BY 4.0 and says to cite Vaucher, Spitz, Catasta, and West. Its quotation-centric files are annual compressed JSONL files; the 2008 file is approximately 1.35 GB compressed and 2020 approximately 0.83 GB. Each record includes quote text, a speaker, occurrence metadata, and article URLs. This would meet the numeric scale goal, but the text is republished verbatim from news content. The Zenodo record's CC BY label is not evidence that the dataset depositors control every publisher's copyright or grant all rights in each excerpt. Creative Commons itself cautions that a CC license may not supply all permissions needed for a particular use, and that other rights may apply. For this reason, Quotebank is not being imported into the shared production database until the app owner obtains a rights determination or source-owner clearance. [1] [2] [3]

### Mendeley “Quote Following” — below scale and includes an IP caveat

The record states CC BY 4.0 and describes 618,328 quote instances from 123,396 articles. It also calls the publication a “partially-sanitized dataset” designed as a compromise to preserve valuable intellectual property. It is below one million rows and its contents are drawn from news articles, so the stated dataset license alone does not resolve rights to republish the underlying quotes. Not selected. [4]

### Other candidates not selected

The Hugging Face `Abirate/english_quotes` card says its content was scraped from Goodreads and declares CC BY 4.0 for the dataset creator's work. That declaration does not document permission from the quoted authors or Goodreads for large-scale app redistribution; the corpus is also small relative to the target. Not selected. [5]

Kaggle's “Quotes-500k” metadata describes quote, author, and category columns, but both the public page and public API report the license as “Unknown.” It is not suitable as a legally cleared source without further permission. [6]

## Decision and next requirement

The app retains its existing 18 original seed quotes and quote-catalog schema. No external rows were inserted. Before importing one million records, provide a source that clearly grants republication rights for the quote text itself (including commercial/mobile-app use if applicable), or obtain written rights-holder permission. Import must retain the dataset citation/license and quote-level source attribution, deduplicate server-side, and report the verified inserted-row count. Quotebank remains a technically feasible candidate only after that rights question is resolved; it has no topic/category labels, so its content would also need a transparent category strategy rather than invented labels.

## Preview DNS check

The Preview origin configured for the project resolved from the Sandbox at 2026-12-03 17:46 UTC and returned HTTP 200 over HTTPS. Local Metro was also previously returning HTTP 200. This means the screenshot's `ERR_NAME_NOT_RESOLVED` was not reproducible from the current Sandbox check. The evidence does not prove that the user's Android app/browser network path can reach Preview; retry Preview from the Manus app. No code change was made to address DNS.

## References

[1]: https://zenodo.org/records/4277311 "Quotebank dataset record"
[2]: https://zenodo.org/api/records/4277311 "Quotebank machine-readable metadata and license"
[3]: https://creativecommons.org/licenses/by/4.0/deed.en "Creative Commons Attribution 4.0 deed"
[4]: https://data.mendeley.com/datasets/g8c5wgmfgr "Quote Following dataset page"
[5]: https://huggingface.co/datasets/Abirate/english_quotes/raw/main/README.md "English quotes dataset card"
[6]: https://www.kaggle.com/api/v1/datasets/view/manann/quotes-500k "Kaggle dataset public API metadata"
