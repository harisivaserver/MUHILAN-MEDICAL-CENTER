-- Run ONLY after a pharmacist/admin has verified product information.
-- Restricted/hospital medicines are never enabled for online sale.
begin;
update public.products set sale_status = 'Restricted', requires_prescription = true where rx_status = 'RESTRICTED';
update public.products set sale_status = 'Active' where rx_status in ('OTC', 'RX') and sale_status = 'Pending Review';
commit;
