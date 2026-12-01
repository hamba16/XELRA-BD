exports.onExecutePostLogin = async (event, api) => {
  if (event.client.client_id === 'BEfl4AuN0qL34j0k1KYeGQW3g9boJUPF') {
    api.idToken.setCustomClaim('role', 'authenticated');
  }
};
