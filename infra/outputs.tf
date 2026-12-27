output "instance_id" {
  description = "OCID of the created A1 ARM64 VM"
  value       = oci_core_instance.vm.id
}

output "reserved_public_ip" {
  description = "Stable Reserved Public IP (point DuckDNS & ORACLE_HOST here)"
  value       = oci_core_public_ip.reserved.ip_address
}

output "backup_bucket_name" {
  description = "Private OCI Object Storage bucket name (if created)"
  value       = var.create_backup_bucket ? oci_objectstorage_bucket.backups[0].name : null
}
