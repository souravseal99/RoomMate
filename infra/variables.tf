variable "tenancy_ocid" {
  description = "OCI tenancy OCID"
  type        = string
}

variable "user_ocid" {
  description = "OCI user OCID"
  type        = string
}

variable "fingerprint" {
  description = "API key fingerprint"
  type        = string
}

variable "private_key_path" {
  description = "Local path to OCI API private key (.pem)"
  type        = string
}

variable "region" {
  description = "OCI region (pick closest to users, e.g., ap-mumbai-1 or ap-hyderabad-1)"
  type        = string
  default     = "ap-mumbai-1"
}

variable "compartment_ocid" {
  description = "OCI compartment OCID (can equal tenancy_ocid for root compartment)"
  type        = string
}

variable "environment" {
  description = "Environment label: prod or dev"
  type        = string
  default     = "prod"

  validation {
    condition     = contains(["prod", "dev"], var.environment)
    error_message = "environment must be either 'prod' or 'dev'."
  }
}

variable "ssh_public_key" {
  description = "SSH public key installed for the ubuntu user"
  type        = string
}

variable "ssh_allowed_cidr" {
  description = "CIDR allowed for SSH (port 22). Restrict to your IP/32 when possible."
  type        = string
  default     = "0.0.0.0/0"
}

variable "instance_ocpus" {
  description = "OCPUs for VM.Standard.A1.Flex (Always Free tenancy total: 4 OCPUs)"
  type        = number
  default     = 2
}

variable "instance_memory_gb" {
  description = "RAM in GB for VM.Standard.A1.Flex (Always Free tenancy total: 24 GB)"
  type        = number
  default     = 12
}

variable "boot_volume_gb" {
  description = "Boot volume size in GB (Always Free tenancy total: 200 GB)"
  type        = number
  default     = 50
}

variable "create_backup_bucket" {
  description = "Create a private OCI Object Storage bucket for nightly DB backups (recommended: true for prod only)"
  type        = bool
  default     = true
}

variable "backup_retention_days" {
  description = "Auto-delete backup objects older than this many days"
  type        = number
  default     = 30
}
