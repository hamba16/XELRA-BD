variable "supabase_organization_id" { type = string }
variable "existing_supabase_project_ref" {
  type        = string
  default     = null
  description = "Use an approved existing project without creating a project or managing its database password. Import its settings before the first apply."
  validation {
    condition     = var.existing_supabase_project_ref == null || can(regex("^[a-z]{20}$", var.existing_supabase_project_ref))
    error_message = "Use the existing Supabase project's 20-letter reference, or null for a new project."
  }
}
variable "backup_retention_enabled" {
  type        = bool
  default     = false
  description = "Enable daily/weekly/monthly tier expiry only after an encrypted backup and restore drill pass."
}
variable "supabase_region" {
  type        = string
  description = "Choose the approved provider region explicitly. No default account or region."
}
variable "database_password" {
  type      = string
  default   = null
  sensitive = true
  validation {
    condition     = var.existing_supabase_project_ref != null || try(length(var.database_password) >= 24, false)
    error_message = "New projects require a generated password of at least 24 characters using TF_VAR_database_password. Existing projects do not require or rotate a password."
  }
}
variable "cloudflare_account_id" { type = string }
variable "netlify_site_id" {
  type        = string
  description = "ID returned by bootstrap-netlify.mjs; the official provider configures existing sites."
}
variable "name_prefix" {
  type    = string
  default = "xelra"
  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{2,30}$", var.name_prefix))
    error_message = "Use 3-31 lowercase letters, digits or hyphens, starting with a letter."
  }
}
variable "app_hostname" {
  type    = string
  default = "xelra.dreniak.com"
  validation {
    condition     = can(regex("^[a-z0-9.-]+\\.[a-z]+$", var.app_hostname))
    error_message = "Provide a DNS hostname, without a scheme or path."
  }
}
