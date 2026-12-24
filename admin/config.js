/* Create a GitHub OAuth App and enable Device Flow. Paste its Client ID below. This is an authorization grant for release publishing, not a GitHub-based Orion customer/admin account.
   Homepage URL: https://narahcgg-wq.github.io/OrionOptimized/
   Authorization callback URL is not used by the Device Flow.
   Grant only the public_repo scope. Never put a client secret or personal access token here. */
window.ORION_ADMIN_CONFIG = {
  clientId: "REPLACE_WITH_GITHUB_OAUTH_APP_CLIENT_ID",
  owner: "narahcgg-wq",
  repo: "OrionOptimized",
  allowedUser: "narahcgg-wq"
};