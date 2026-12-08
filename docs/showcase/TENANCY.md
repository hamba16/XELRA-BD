# Organisation and operating regions

XELRA is one Dreniak deployment. Amendment 1 specifies one legal entity, Dreniak Limited, operating in Uganda, Kenya and the UK with equal active status. Existing Uganda legal-name wording is not renamed by that display model. Region is optional operating context, not an access boundary or a separate tenancy. No tenant identifier is added.

Future country/entity tables must remain additive. Existing records retain Uganda/UGX behavior; region filters cannot expand database permissions or hide unclassified records without disclosure. Optional registration details start empty and require authorised owner entry. Country primitives are independently configurable, audited and disabled without deleting historical data.

A multi-tenant future would require explicit tenant ownership on every business object, independently verified RLS and RPC isolation, storage-key boundaries, identity provisioning, secrets, jobs, backup/restore, billing and cross-tenant access tests. A division lens or country filter would not provide that isolation. This is an architectural boundary, not an implemented multi-tenant feature.
