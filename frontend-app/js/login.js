const API_BASE_URL =
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1'
        ? 'http://localhost:3000/api'
        : location.hostname.startsWith('webproject-frontend-app-2jtd-')
            ? 'https://web-project-git-feature-activity-grouping-tctdat2007-lang.vercel.app/api'
            : 'https://web-project-ashen-three.vercel.app/api';

const GOOGLE_CLIENT_ID = '382501830356-65vgsefid73ilp0l35k2u0a5fmcd45ap.apps.googleusercontent.com';

window.addEventListener('load', () => {
    if (sessionStorage.getItem('token')) {
        location.href = 'app.html';
        return;
    }
    google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleGoogleLogin });
    google.accounts.id.renderButton(document.getElementById('googleSignIn'), {
        theme: 'outline', size: 'large', text: 'signin_with', width: 320
    });
});

async function handleGoogleLogin(response) {
    const message = document.getElementById('loginMessage');
    message.textContent = 'Signing in...';
    try {
        const result = await fetch(`${API_BASE_URL}/auth/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credential: response.credential })
        });
        const data = await result.json();
        if (!result.ok) {
            message.textContent = data.error || 'Login failed';
            return;
        }
        sessionStorage.setItem('token', data.token);
        sessionStorage.setItem('user', JSON.stringify(data.user));
        message.textContent = `Welcome ${data.user.name}`;
        location.href = 'app.html';
    } catch (error) {
        console.error('Login error:', error);
        message.textContent = 'Cannot connect to backend server';
    }
}
