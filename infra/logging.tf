resource "google_project_iam_audit_config" "artifact_registry" {
  project = var.project_id
  service = "artifactregistry.googleapis.com"
  audit_log_config {
    log_type = "DATA_WRITE"
  }
}
