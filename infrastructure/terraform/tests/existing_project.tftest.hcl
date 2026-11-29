mock_provider "supabase" {}
mock_provider "cloudflare" {}
mock_provider "netlify" {}

variables {
  supabase_organization_id = "fixture-organization"
  supabase_region          = "eu-west-1"
  cloudflare_account_id    = "00000000000000000000000000000000"
  netlify_site_id          = "00000000-0000-0000-0000-000000000000"
}

run "existing_project_does_not_manage_password" {
  command = plan
  variables {
    existing_supabase_project_ref = "abcdefghijklmnopqrst"
  }
  assert {
    condition     = length(supabase_project.production) == 0
    error_message = "Existing-project mode must not create or update a Supabase project."
  }
  assert {
    condition     = supabase_settings.production.project_ref == "abcdefghijklmnopqrst"
    error_message = "Settings must target only the approved existing project."
  }
}

run "new_project_requires_password" {
  command         = plan
  expect_failures = [var.database_password]
}

run "new_project_keeps_creation_path" {
  command = plan
  variables {
    database_password = "synthetic-unused-by-mock-provider"
  }
  assert {
    condition     = length(supabase_project.production) == 1
    error_message = "New-project mode must retain its single protected project."
  }
}
