resource "github_branch_protection" "main" {
  repository_id                   = github_repository.app.node_id
  pattern                         = "main"
  enforce_admins                  = true
  require_conversation_resolution = true

  required_status_checks {
    strict   = true
    contexts = ["static", "database"]
  }

  required_pull_request_reviews {
    dismiss_stale_reviews           = true
    require_last_push_approval      = true
    required_approving_review_count = 1
  }
}
