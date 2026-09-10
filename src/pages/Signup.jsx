import { useState } from 'react';
import { auth, db } from '../firebaseConfig'; 
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';

const Signup = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('member');
  const [adminKey, setAdminKey] = useState(''); // New state for secret key
  const navigate = useNavigate();

  // Define your secret key here
  const SECRET_ADMIN_CODE = "SAHDEV@2026"; 

  const handleSignup = async (e) => {
    e.preventDefault();

    // Verification Logic: If role is admin, check the secret key
    if (role === 'admin' && adminKey !== SECRET_ADMIN_CODE) {
      return Swal.fire('Access Denied', 'Invalid Secret Admin Key!', 'error');
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        email: user.email,
        role: role,
        createdAt: new Date()
      });

      Swal.fire('Success!', 'Account created successfully!', 'success');
      navigate('/login');
    } catch (error) {
      Swal.fire('Error!', error.message, 'error');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border-t-4 border-blue-600">
        <h2 className="text-2xl font-black mb-6 text-center text-gray-800 uppercase">Create Account</h2>
        <form onSubmit={handleSignup} className="flex flex-col gap-4">
          <input 
            type="email" placeholder="Email Address" 
            className="border p-3 rounded-lg outline-none focus:ring-2 focus:ring-blue-400" 
            required 
            onChange={(e) => setEmail(e.target.value)} 
          />
          <input 
            type="password" placeholder="Password" 
            className="border p-3 rounded-lg outline-none focus:ring-2 focus:ring-blue-400" 
            required 
            onChange={(e) => setPassword(e.target.value)} 
          />
          
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-gray-400 uppercase">Register As:</label>
            <select 
              className="border p-3 rounded-lg outline-none bg-gray-50 font-bold"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="member">Team Member</option>
              <option value="admin">Project Admin</option>
            </select>
          </div>

          {/* Show this field only if Admin is selected */}
          {role === 'admin' && (
            <div className="flex flex-col gap-1 animate-pulse">
              <label className="text-xs font-bold text-red-500 uppercase">Secret Admin Key</label>
              <input 
                type="password" 
                placeholder="Enter Secret Code" 
                className="border-2 border-red-200 p-3 rounded-lg outline-none focus:ring-2 focus:ring-red-400"
                required
                onChange={(e) => setAdminKey(e.target.value)}
              />
            </div>
          )}

          <button type="submit" className="bg-blue-600 text-white p-3 rounded-lg font-bold hover:bg-blue-700 transition shadow-lg mt-2">
            SIGN UP
          </button>
        </form>
      </div>
    </div>
  );
};

export default Signup;