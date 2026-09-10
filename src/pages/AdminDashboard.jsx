import { useState, useEffect } from 'react';
import { auth, db } from '../firebaseConfig';
import { deleteUser } from 'firebase/auth';
import { 
  doc, 
  deleteDoc, 
  updateDoc, 
  collection, 
  getDocs, 
  query, 
  where, 
  onSnapshot,
  addDoc
} from 'firebase/firestore';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = ({ user }) => {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, completed: 0, pending: 0 });
  const [newTitle, setNewTitle] = useState('');
  const [newAssignee, setNewAssignee] = useState('');
  const navigate = useNavigate();

  // 1. Fetch Real-time Statistics and Tasks from Firestore
  useEffect(() => {
    const q = collection(db, "tasks");
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const taskList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTasks(taskList);

      // Calculate numbers dynamically
      const completed = taskList.filter(t => t.status === 'completed').length;
      setStats({
        total: taskList.length,
        completed: completed,
        pending: taskList.length - completed
      });
    });

    return () => unsubscribe();
  }, []);

  // 2. Add a New Task to the Database
  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newAssignee.trim()) return;

    try {
      await addDoc(collection(db, "tasks"), {
        title: newTitle,
        assignedTo: newAssignee,
        status: 'pending', // Default status for new tasks
        createdAt: new Date()
      });

      // Reset form input fields
      setNewTitle('');
      setNewAssignee('');
      Swal.fire('Success', 'New task added successfully!', 'success');
    } catch (error) {
      console.error("Error adding task:", error);
      Swal.fire('Error', 'Failed to create task.', 'error');
    }
  };

  // 3. Update the Status of an Existing Task (Pending <-> Completed)
  const handleStatusChange = async (taskId, currentStatus) => {
    const nextStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    try {
      await updateDoc(doc(db, "tasks", taskId), {
        status: nextStatus
      });
    } catch (error) {
      console.error("Error updating status:", error);
      Swal.fire('Error', 'Failed to update task status.', 'error');
    }
  };

  // 4. Delete a Task Permanently
  const handleDeleteTask = async (taskId) => {
    try {
      const confirm = await Swal.fire({
        title: 'Delete Task?',
        text: "Are you sure you want to remove this task?",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        confirmButtonText: 'Yes, delete'
      });

      if (confirm.isConfirmed) {
        await deleteDoc(doc(db, "tasks", taskId));
        Swal.fire('Deleted', 'Task has been removed.', 'success');
      }
    } catch (error) {
      console.error("Error deleting task:", error);
    }
  };

  // 5. Handle Admin Account Deletion with Rights Transfer
  const handleDeleteAdminAccount = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const confirm = await Swal.fire({
      title: 'Are you sure?',
      text: "As an Admin, you must transfer your rights to a member before deleting your account.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      confirmButtonText: 'Yes, proceed'
    });

    if (!confirm.isConfirmed) return;

    try {
      const memberQuery = query(collection(db, "users"), where("role", "==", "member"));
      const querySnapshot = await getDocs(memberQuery);
      
      let memberOptions = {};
      querySnapshot.forEach((doc) => {
        memberOptions[doc.id] = doc.data().email;
      });

      if (Object.keys(memberOptions).length === 0) {
        return Swal.fire('Error', 'No members found. You must have at least one member to transfer admin rights to.', 'error');
      }

      const { value: newAdminId } = await Swal.fire({
        title: 'Select New Admin',
        input: 'select',
        inputOptions: memberOptions,
        inputPlaceholder: 'Choose a member to promote',
        showCancelButton: true,
        inputValidator: (value) => {
          if (!value) return 'Successor selection is mandatory!';
        }
      });

      if (!newAdminId) return;

      await updateDoc(doc(db, "users", newAdminId), { role: 'admin' });
      await deleteDoc(doc(db, "users", currentUser.uid));
      await deleteUser(currentUser);

      await Swal.fire('Deleted', 'Admin rights transferred and account removed.', 'success');
      navigate('/signup');

    } catch (error) {
      console.error("Deletion Error:", error);
      if (error.code === 'auth/requires-recent-login') {
        Swal.fire('Security Alert', 'Please re-login to verify your identity before deleting.', 'info');
      } else {
        Swal.fire('Error', 'An unexpected error occurred.', 'error');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* HEADER SECTION */}
      <div className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">ADMIN DASHBOARD</h1>
          <p className="text-gray-500 font-medium">Logged in as: {user?.email}</p>
        </div>
        <button 
          onClick={() => auth.signOut()} 
          className="bg-white border-2 border-gray-200 px-4 py-2 rounded-lg font-bold hover:bg-gray-100 transition"
        >
          LOGOUT
        </button>
      </div>

      {/* STATISTICS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-white p-6 rounded-2xl shadow-sm border-b-4 border-blue-500">
          <span className="text-xs font-black text-gray-400 uppercase">Total Projects</span>
          <p className="text-3xl font-black text-gray-800">{stats.total}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border-b-4 border-green-500">
          <span className="text-xs font-black text-gray-400 uppercase">Completed</span>
          <p className="text-3xl font-black text-gray-800">{stats.completed}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border-b-4 border-orange-500">
          <span className="text-xs font-black text-gray-400 uppercase">Pending</span>
          <p className="text-3xl font-black text-gray-800">{stats.pending}</p>
        </div>
      </div>

      {/* NEW SECTION: ADD NEW TASK FORM */}
      <div className="bg-white rounded-2xl shadow-sm p-6 mb-10 border border-gray-100">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Create New Task</h2>
        <form onSubmit={handleAddTask} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input 
            type="text" 
            placeholder="Task Title" 
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="border p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-400 text-sm"
            required
          />
          <input 
            type="text" 
            placeholder="Assign To (Name or Email)" 
            value={newAssignee}
            onChange={(e) => setNewAssignee(e.target.value)}
            className="border p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-400 text-sm"
            required
          />
          <button type="submit" className="bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition py-3">
            + ADD TASK
          </button>
        </form>
      </div>

      {/* TASK LIST TABLE WITH CONTROL ACTIONS */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden mb-16 border border-gray-100">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">Recent Tasks</h2>
        </div>
        <table className="w-full text-left">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-4 text-xs font-bold text-gray-500 uppercase">Task Name</th>
              <th className="p-4 text-xs font-bold text-gray-500 uppercase">Assigned To</th>
              <th className="p-4 text-xs font-bold text-gray-500 uppercase">Status Action</th>
              <th className="p-4 text-xs font-bold text-gray-500 uppercase">Remove</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map(task => (
              <tr key={task.id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                <td className="p-4 font-medium text-gray-700">{task.title}</td>
                <td className="p-4 text-gray-500 text-sm">{task.assignedTo}</td>
                <td className="p-4">
                  {/* Clickable Status toggle action */}
                  <button
                    onClick={() => handleStatusChange(task.id, task.status)}
                    className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider transition-all ${
                      task.status === 'completed' 
                        ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                        : 'bg-orange-100 text-orange-700 hover:bg-orange-200'
                    }`}
                  >
                    {task.status === 'completed' ? '✓ Completed' : '⏳ Pending'}
                  </button>
                </td>
                <td className="p-4">
                  {/* Task deletion trigger button */}
                  <button 
                    onClick={() => handleDeleteTask(task.id)}
                    className="text-xs font-bold text-red-500 hover:text-red-700 hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {tasks.length === 0 && (
              <tr>
                <td colSpan="4" className="p-10 text-center text-gray-400 italic">No tasks found in the database.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* DANGER ZONE / ACCOUNT SETTINGS */}
      <div className="mt-20 pt-10 border-t border-gray-200">
        <div className="bg-red-50 border-2 border-red-100 rounded-3xl p-8 max-w-3xl mx-auto text-center">
          <h2 className="text-red-700 font-black text-xl mb-2 uppercase">Danger Zone</h2>
          <p className="text-red-600/70 text-sm mb-6">
            Deleting your admin account is permanent. You must transfer your privileges to another member before proceeding.
          </p>
          <button 
            onClick={handleDeleteAdminAccount}
            className="bg-red-600 text-white px-10 py-3 rounded-xl font-black hover:bg-red-700 transition-all shadow-lg hover:shadow-red-200"
          >
            DELETE ADMIN ACCOUNT
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;