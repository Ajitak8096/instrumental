const API = 'http://127.0.0.1:8000'; // Flask backend URL

const tabSignIn = document.getElementById('tabSignIn');
const tabSignUp = document.getElementById('tabSignUp');
const signInPane = document.getElementById('signInPane');
const signUpPane = document.getElementById('signUpPane');

// Tab switching
tabSignIn.onclick = () => {
  tabSignIn.classList.add('active');
  tabSignUp.classList.remove('active');
  signInPane.classList.add('active');
  signUpPane.classList.remove('active');
};
tabSignUp.onclick = () => {
  tabSignUp.classList.add('active');
  tabSignIn.classList.remove('active');
  signUpPane.classList.add('active');
  signInPane.classList.remove('active');
};

// Sign up handler
document.getElementById('signupBtn').onclick = async () => {
  const u = document.getElementById('signupUser').value.trim();
  const p = document.getElementById('signupPass').value.trim();
  const msg = document.getElementById('signupMsg');
  msg.textContent = '';

  if (!u || !p) {
    msg.textContent = 'Fill both fields';
    return;
  }

  try {
    const res = await fetch(`${API}/register`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      credentials: 'include',
      body: JSON.stringify({username: u, password: p})
    });

    if (res.ok) {
      alert('Account created — please sign in');
      tabSignIn.click();
      // Clear signup fields
      document.getElementById('signupUser').value = '';
      document.getElementById('signupPass').value = '';
    } else {
      const j = await res.json();
      msg.textContent = j.error || 'Failed to register';
    }
  } catch (err) {
    msg.textContent = 'Network error';
  }
};

// Sign in handler
document.getElementById('signinBtn').onclick = async () => {
  const u = document.getElementById('signinUser').value.trim();
  const p = document.getElementById('signinPass').value.trim();
  const msg = document.getElementById('signinMsg');
  msg.textContent = '';

  if (!u || !p) {
    msg.textContent = 'Fill both fields';
    return;
  }

  try {
    const res = await fetch(`${API}/login`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      credentials: 'include',
      body: JSON.stringify({username: u, password: p})
    });

    if (res.ok) {
      // Redirect on successful login
      window.location.href = '/app.html';
    } else {
      const j = await res.json();
      msg.textContent = j.error || 'Invalid credentials';
    }
  } catch (err) {
    msg.textContent = 'Network error';
  }
};
