# Architecture rules

- Public booking inserts use a client-generated UUID without returning appointment rows; private appointment reads remain protected by administrator-only policies.
- Public appointment permissions validate the active service snapshot and pending, unlinked booking fields in the database; browser validation alone is not an authorization boundary.
- New appointment AI summaries use a private database queue and a per-job capability; atomic database leases prevent duplicate inference and unknown outcomes are never automatically replayed.
- Summary inference runs only on the server through the AI Gateway SDK; dashboard reads never initiate inference and administrator actions verify roles before privileged queue access.