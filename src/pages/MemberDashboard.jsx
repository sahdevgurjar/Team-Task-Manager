import { useState, useEffect } from 'react';
import { auth, db } from '../firebaseConfig';
import { deleteUser } from 'firebase/auth';
import { 
  doc, 
  deleteDoc, 
  updateDoc, 
  collection, 
  query, 
  where, 
  onSnapshot 
} from 'firebase/firestore';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';

const MemberDashboard = ({ user }) => {
  const [myTasks, setMyTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, completed: 0, pending: 0 });
  const navigate = useNavigate();

  // 1. Fetch Real-time Tasks assigned ONLY to this specific logged-in member
  useEffect(() => {
    if (!user?.email) return;

    // Query to filter tasks where assignedTo matches the current user's email
    const q = query(collection(db, "tasks"), where("assignedTo", "==", user.email));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const taskList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMyTasks(taskList);

      // Calculate personal task statistics dynamically
      const completed = taskList.filter(t => t.status === 'completed').length;
      setStats({
        total: taskList.length,
        completed: completed,
        pending: taskList.length - completed
      });
    });

    return () => unsubscribe();
  }, [user]);

  // 2. Toggle Task Status (Members can switch between pending and completed)
  const handleStatusToggle = async (taskId, currentStatus) => {
    const nextStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    try {
      await updateDoc(doc(db, "tasks", taskId), {
        status: nextStatus
      });
      
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: `Task marked as ${nextStatus}`,
        showConfirmButton: false,
        timer: 1500
      });
    } catch (error) {
      console.error("Error updating member task status:", error);
      Swal.fire('Error', 'Could not update status.', 'error');
    }
  };

  // 3. Handle Member Account Deletion (No rights transfer needed for standard members)
  const handleDeleteMemberAccount = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const confirm = await Swal.fire({
      title: 'Are you completely sure?',
      text: "Your member account will be permanently deleted from the system.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      confirmButtonText: 'Yes, delete my account'
    });

    if (!confirm.isConfirmed) return;

    try {
      // Step A: Remove user documentation from Firestore database
      await deleteDoc(doc(db, "users", currentUser.uid));

      // Step B: Wipe account authentication from Firebase Instance
      await deleteUser(currentUser);

      await Swal.fire('Account Deleted', 'Your profile has been successfully removed.', 'success');
      navigate('/signup');
    } catch (error) {
      console.error("Member Deletion Error:", error);
      if (error.code === 'auth/requires-recent-login') {
        Swal.fire('Security Check', 'Please log out and log back in to verify your access credentials.', 'info');
      } else {
        Swal.fire('Error', 'Failed to complete deletion setup.', 'error');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* HEADER SECTION */}
      <div className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">MEMBER DASHBOARD</h1>
          <p className="text-gray-500 font-medium">Welcome back, {user?.email}</p>
        </div>
        <button 
          onClick={() => auth.signOut()} 
          className="bg-white border-2 border-gray-200 px-4 py-2 rounded-lg font-bold hover:bg-gray-100 transition"
        >
          LOGOUT
        </button>
      </div>

      {/* WORKSPACE ANALYTICS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-white p-6 rounded-2xl shadow-sm border-b-4 border-indigo-500">
          <span className="text-xs font-black text-gray-400 uppercase">My Total Tasks</span>
          <p className="text-3xl font-black text-gray-800">{stats.total}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border-b-4 border-green-500">
          <span className="text-xs font-black text-gray-400 uppercase">My Completed Work</span>
          <p className="text-3xl font-black text-gray-800">{stats.completed}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border-b-4 border-orange-500">
          <span className="text-xs font-black text-gray-400 uppercase">My Action Items</span>
          <p className="text-3xl font-black text-gray-800">{stats.pending}</p>
        </div>
      </div>

      {/* PERSONAL WORKSPACE TABLES */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden mb-16 border border-gray-100">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">Tasks Assigned to Me</h2>
          <p className="text-xs text-gray-400 mt-1">Click on the status badges to change progress states.</p>
        </div>
        <table className="w-full text-left">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-4 text-xs font-bold text-gray-500 uppercase">Task Assignment Name</th>
              <th className="p-4 text-xs font-bold text-gray-500 uppercase text-center">Progress Status Action</th>
            </tr>
          </thead>
          <tbody>
            {myTasks.map(task => (
              <tr key={task.id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                <td className="p-4 font-medium text-gray-700">{task.title}</td>
                <td className="p-4 text-center">
                  {/* Interactive toggle control allowing members to update their own statuses */}
                  <button
                    onClick={() => handleStatusToggle(task.id, task.status)}
                    className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all ${
                      task.status === 'completed' 
                        ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                        : 'bg-orange-100 text-orange-700 hover:bg-orange-200'
                    }`}
                  >
                    {task.status === 'completed' ? '✓ Completed' : '⏳ In Progress'}
                  </button>
                </td>
              </tr>
            ))}
            {myTasks.length === 0 && (
              <tr>
                <td colSpan="2" className="p-10 text-center text-gray-400 italic">No task metrics assigned to this email address.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* DANGER ZONE / INDEPENDENT CLEANUP SECTION */}
      <div className="mt-20 pt-10 border-t border-gray-200">
        <div className="bg-red-50 border-2 border-red-100 rounded-3xl p-8 max-w-3xl mx-auto text-center">
          <h2 className="text-red-700 font-black text-xl mb-2 uppercase">Danger Zone</h2>
          <p className="text-red-600/70 text-sm mb-6">
            Deleting your member account is a non-reversible structural action. All local access points will be dropped immediately.
          </p>
          <button 
            onClick={handleDeleteMemberAccount}
            className="bg-red-600 text-white px-10 py-3 rounded-xl font-black hover:bg-red-700 transition-all shadow-lg hover:shadow-red-200"
          >
            DELETE MEMBER ACCOUNT
          </button>
        </div>
      </div>
    </div>
  );
};

export default MemberDashboard;