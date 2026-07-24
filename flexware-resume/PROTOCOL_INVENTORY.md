# Flexware Commissioning / Validation Inventory

Source list from work performed at Flexware Innovation for an Eli Lilly project. Protocol IDs are treated as SAT/OQ-style verification scripts unless your site package labels them otherwise.

## Protocol map (known + inferred)

| ID | Title (your label) | Likely phase | Resume skill cluster | Status |
|----|--------------------|--------------|----------------------|--------|
| 003 | HMI object configuration testing | IQ / config verify | HMI/SCADA config, tag binding, graphics objects | Confirmed |
| 007 | OSI PI connection testing | IQ / interface | Historian interface, AVEVA/OSIsoft PI, tag mapping | Confirmed |
| 501 | Timesync | OQ / infrastructure | NTP / time sync, data integrity (ALCOA+ contemporaneous) | Confirmed |
| 502 | User group testing | OQ / security | RBAC, access control, 21 CFR Part 11 access | Confirmed |
| 503 | HMI design verification | OQ / HMI | HMI design vs SDS/URS, display verification | Confirmed |
| 504 | Alarm testing | OQ / alarms | Alarm management, priority, acknowledgment, logging | Confirmed |
| 505 | Parameter testing (UPP / recipe) | OQ / batch recipe | Recipe/UPP parameters, setpoint limits, batch control | Confirmed |
| 507? | Loop check verification testing | IQ/OQ / I/O | I/O loop checks, field device to HMI/PLC verify | Probable ID. Confirm in protocol index |
| 510 | GIRP connection verification | OQ / interface | External system interface (GIRP), connection/handshake | Confirmed |
| 511 | Recipe connection and batch end interlock | OQ / batch / interlock | Recipe interface, batch end interlocks / permissives | Confirmed |
| 513 | Data collection testing | OQ / historian | Process data historization, buffering, collection continuity | Confirmed |
| 515 | Action audit trail verification | OQ / compliance | Audit trail, operator action logging, Part 11 / Annex 11 | Confirmed |

### Confirm 507

Loop check is usually present in automation SAT packages and often sits near alarm/parameter work. Search the master index for: `loop`, `I/O`, `IO`, `signal`, `field device`, `analog`, `digital`.

---

## What to count from executed protocols (resume numbers)

Pull these from signed protocols, attachments, and deviation logs. Blank cells are the ones that turn this list into resume metrics.

| Metric | Where to find it | Your count |
|--------|------------------|------------|
| Protocols executed (total unique IDs) | Master index / executed package | |
| Protocols you led vs supported | Signatures (tester / witness / reviewer) | |
| HMI screens / displays verified (503, 003) | Screen checklists / object matrices | |
| HMI objects / tags configured or checked (003) | Object config tables | |
| Alarms exercised (504) | Alarm test matrices | |
| Recipe / UPP parameters tested (505) | Parameter tables | |
| PI tags / points verified (007, 513) | PI point lists / collection matrices | |
| I/O loops checked (507?) | Loop check sheets | |
| User roles / groups verified (502) | Security matrix | |
| Audit trail actions proven (515) | Action/result tables | |
| External interfaces verified (007, 510, 511 recipe connection) | Interface test cases | |
| Batch end interlocks verified (511) | Interlock / permissive matrices | |
| Deviations opened / closed | Deviation / exception log | |
| Punchlist / defects found and cleared | Punchlist | |
| Systems / areas covered (lines, skids, units) | Scope section of protocols | |

---

## Skill clusters (how to package this on a resume)

### 1. Regulated automation verification (GMP / Part 11 adjacent)

Protocols: 501, 502, 515, plus 513 and 007 as supporting data-integrity evidence.

Resume angle: executed OQ-style verification for time sync, role-based access, and operator-action audit trails on a Flexware-delivered automation stack.

### 2. HMI / SCADA verification

Protocols: 003, 503, 504, (507 loop check if confirmed).

Resume angle: verified HMI object configuration, design against approved graphics/spec, and alarm behavior end-to-end.

### 3. Recipe / parameter (UPP) and batch interlock testing

Protocols: 505, 511.

Resume angle: exercised Unit Procedure Parameters / recipe setpoints and limits, verified recipe connection, and confirmed batch end interlock / permissive behavior.

### 4. Historian and data path (OSI PI)

Protocols: 007, 513, (501 timestamps matter here).

Resume angle: verified OSI PI connectivity and process data collection path from control system to historian.

### 5. System integration / interfaces

Protocols: 510 GIRP, 007 PI, 511 recipe connection.

Resume angle: verified cross-system connections required for production data and recipe/execution flow, including batch end interlocks.

---

## Resume bullet templates (fill brackets)

Use only numbers you can defend from signed docs.

1. Executed **[N]** automation verification protocols (Flexware / Eli Lilly) spanning HMI configuration, alarms, recipes/UPP, OSI PI connectivity, data collection, and audit-trail controls.
2. Verified **[N]** HMI displays / objects against approved design and configuration matrices (protocols 003, 503).
3. Completed alarm verification covering **[N]** alarm conditions, including annunciation, acknowledgment, and logging behavior (504).
4. Performed UPP / recipe parameter testing for **[N]** parameters / setpoints across **[N]** unit procedures or recipes (505).
5. Verified recipe connection and batch end interlock / permissive behavior across **[N]** interlock conditions (511).
6. Confirmed OSI PI interface and data collection for **[N]** tags / points, including time-sync integrity for historized records (007, 513, 501).
7. Validated role-based user group access and operator-action audit trail behavior supporting 21 CFR Part 11 / data-integrity expectations (502, 515).
8. Verified GIRP and recipe connections required for production data exchange and batch execution (510, 511).
9. Supported loop-check / I/O verification across **[N]** analog and digital points from field device through PLC/HMI indication (507 if confirmed).

### One condensed “hero” bullet

Supported commissioning / OQ verification at Flexware Innovation for an Eli Lilly GMP automation system, covering HMI design and object configuration, alarm and recipe/UPP testing, recipe connection and batch end interlocks, OSI PI connectivity and data collection, GIRP interface checks, user-group security, timesync, and action audit-trail verification.

---

## Keyword bank (ATS-friendly)

Flexware Innovation · Eli Lilly · HMI · SCADA · SAT · OQ · IQ · commissioning · loop check · alarm management · recipe / UPP · batch parameters · recipe connection · batch end interlock · interlocks / permissives · OSI PI · AVEVA PI · historian · data collection · audit trail · 21 CFR Part 11 · Annex 11 · ALCOA+ · RBAC · user groups · NTP / timesync · GIRP · interface verification · data integrity · GMP · life sciences manufacturing · pharmaceutical automation

---

## Gaps to close next (highest resume ROI)

1. Pull the **master protocol index / TOC** and confirm 507 (loop check).
2. Export or photograph count tables: alarms, PI tags, HMI screens, UPP params, loops.
3. Note your role on each protocol: executor, witness, reviewer, deviation owner.
4. Capture scope: which line, skid, area, or system names (if releasable).
5. If signed Flexware / Lilly protocol packages are available (OneDrive or local binders), point an agent at that folder for exact counts.
