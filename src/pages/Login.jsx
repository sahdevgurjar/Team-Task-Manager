import { useState } from 'react';
import { auth, db } from '../firebaseConfig'; 
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth'; // Added reset import
import { doc, getDoc } from 'firebase/firestore';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';

const Login = ({ setUser, setRole }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  // Function to handle Password Reset
  const handleForgotPassword = async () => {
    const { value: resetEmail } = await Swal.fire({
      title: 'Reset Password',
      input: 'email',
      inputLabel: 'Enter your registered email address',
      inputPlaceholder: 'example@mail.com',
      showCancelButton: true,
      confirmButtonText: 'Send Reset Link',
      confirmButtonColor: '#2563eb',
    });

    if (resetEmail) {
      try {
        await sendPasswordResetEmail(auth, resetEmail);
        Swal.fire('Sent!', 'Please check your email inbox for the reset link.', 'success');
      } catch (error) {
        console.error("Reset Error:", error);
        Swal.fire('Error', 'Could not find an account with this email.', 'error');
      }
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      const userDoc = await getDoc(doc(db, "users", user.uid));
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const userRole = userData.role;
        setUser(user);
        setRole(userRole);

        Swal.fire({
          icon: 'success',
          title: 'Welcome Back!',
          timer: 2000,
          showConfirmButton: false
        });

        if (userRole === 'admin') {
          navigate('/admin');
        } else {
          navigate('/member');
        }
      }
    } catch {
      Swal.fire('Login Failed', 'Invalid email or password', 'error');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-96 border-t-4 border-blue-600">
        <h2 className="text-2xl font-bold mb-6 text-center text-gray-800 uppercase">Login Portal</h2>
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <input 
            type="email" 
            placeholder="Email" 
            className="border p-3 rounded-lg outline-none focus:ring-2 focus:ring-blue-400" 
            required 
            onChange={(e) => setEmail(e.target.value)} 
          />
          <input 
            type="password" 
            placeholder="Password" 
            className="border p-3 rounded-lg outline-none focus:ring-2 focus:ring-blue-400" 
            required 
            onChange={(e) => setPassword(e.target.value)} 
          />

          {/* Forgot Password Link - Now Visible */}
          <div className="flex justify-end">
            <button 
              type="button"
              onClick={handleForgotPassword}
              className="text-[10px] font-black text-blue-600 hover:underline uppercase tracking-wider"
            >
              Forgot Password?
            </button>
          </div>

          <button type="submit" className="bg-blue-600 text-white p-3 rounded-lg font-bold hover:bg-blue-700 transition-all">
            LOG IN
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-gray-500">
          New here? <a href="/signup" className="text-blue-600 font-bold hover:underline">Create Account</a>
        </p>
      </div>
    </div>
  );
};

export default Login;