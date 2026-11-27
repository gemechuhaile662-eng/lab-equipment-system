(async () => {
  try {
    console.log('Sending login request to backend...');
    const res = await fetch('http://localhost:4000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@lab.local', password: 'Admin@123' })
    });
    
    const data = await res.json();
    console.log('HTTP Status:', res.status);
    console.log('Response from Backend:', data);
    
    if (res.status === 200) {
      console.log('\n✅ SUCCESS! The backend is working perfectly.');
    } else {
      console.log('\n❌ FAILED. The backend rejected the login.');
    }
  } catch (err) {
    console.error('Error:', err.message);
  }
})();