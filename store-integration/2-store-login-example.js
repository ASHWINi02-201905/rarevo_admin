// Put in your STORE website's login/logout code so the customer's account shows in the admin Visitors page.
// After a successful customer login:
function onCustomerLogin(user) {
  if (window.RVTrack) RVTrack.identify({ name: user.name, email: user.email });
}
// On logout:
function onCustomerLogout() {
  if (window.RVTrack) RVTrack.identify(null);
}
// Optional (React/Next/any SPA): instead of calling identify, expose the current user and the tracker will read it:
// window.RV_TRACK_USER = () => currentUser ? { name: currentUser.name, email: currentUser.email } : null;
