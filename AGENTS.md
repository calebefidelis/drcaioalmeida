# Architecture rules

- Public booking inserts use a client-generated UUID without returning appointment rows; private appointment reads remain protected by administrator-only policies.
- Public appointment permissions validate the active service snapshot and pending, unlinked booking fields in the database; browser validation alone is not an authorization boundary.