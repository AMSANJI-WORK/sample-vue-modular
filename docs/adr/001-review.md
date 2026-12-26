# 001 · Retain drafts after conflicting reviews

Two reviewers can act on the same row. The server verifies the role and compares the submitted version to the current record before applying a transition. A stale version returns 409. Refresh the displayed record while keeping the note local so the reviewer can compare the change.

Never replay a decision automatically. A fresh record may have entered a terminal state. The single process fixture keeps comparisons synchronous. A multi-instance service would require a conditional update in the database.
