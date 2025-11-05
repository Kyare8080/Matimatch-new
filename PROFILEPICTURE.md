 1. SeekerProfilePage.js - Profile Picture Upload (line 180)
  // Before:
  const token = localStorage.getItem('token');

  // After:
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');

  2. SeekerProfilePage.js - Banner Color Change (line 236)
  // Before:
  const token = localStorage.getItem('token');

  // After:
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');

  3. ProviderProfilePage.js - Profile Picture Upload (line 56)
  // Same fix as above

  4. ProviderProfilePage.js - Banner Color Change (line 101)
  // Same fix as above

  How to Test the Fix

  1. Refresh your browser to reload the updated code
  2. Try uploading a profile picture again
  3. The upload should now work correctly regardless of whether you used "Remember Me" during login

  Additional Notes

  - Your token might still be expired if it's older than 24 hours (or 7 days with "Remember Me")
  - If you still get the error after this fix, log out and log back in to get a fresh token
  - The fix ensures consistent token retrieval across all profile customization features

  The changes are complete and should resolve your 403 error!