# Resume quantification cheat sheet

## Confirmed protocol coverage: 11 IDs

003, 007, 501, 502, 503, 504, 505, 510, 513, 515, plus probable 507 (loop check). 511 still unknown.

## Coverage scorecard (self-rate after counting)

| Cluster | Protocols | Resume strength if you have counts |
|---------|-----------|------------------------------------|
| HMI/SCADA | 003, 503, 504 | High |
| Security / Part 11 | 502, 515, 501 | High |
| Historian / PI | 007, 513 | High |
| Recipe / UPP | 505 | Medium-High (strong if param count is large) |
| Interfaces | 510, 511? | Medium until 511 identified |
| Field I/O | 507? | High if loop count is large |

## Fast quantification workflow (from your binders)

1. Open master index. Confirm every 5xx/00x ID and title.
2. For each executed protocol, copy the number of test cases / rows in the main matrix.
3. Sum by cluster (HMI, alarms, PI tags, UPP params, loops, audit actions).
4. Drop those numbers into the templates in `PROTOCOL_INVENTORY.md`.

## What managers / recruiters actually care about

- Breadth: HMI + alarms + recipes + historian + audit trail + interfaces (you already have this).
- Scale: screens, tags, alarms, loops, parameters (needs counts from docs).
- Regulated language: OQ/SAT, Part 11, audit trail, data integrity (use carefully and accurately).
- Ownership: led vs assisted, deviations closed, punchlist cleared.
