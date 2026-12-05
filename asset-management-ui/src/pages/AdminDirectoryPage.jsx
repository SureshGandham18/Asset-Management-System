import { useCallback, useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

export default function AdminDirectoryPage() {
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState({ type: '', text: '' });

  // Department form state
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');

  // Employee form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empDeptId, setEmpDeptId] = useState('');

  // User login provisioning state
  const [selectedEmpEmail, setSelectedEmpEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('ROLE_EMPLOYEE');

  const showMessage = (type, text) => {
    setBanner({ type, text });
  };

  const loadDirectoryData = useCallback(async () => {
    setLoading(true);
    try {
      const [deptRes, empRes] = await Promise.all([
        axiosClient.get('/departments'),
        axiosClient.get('/employees'),
      ]);

      setDepartments(deptRes.data);
      setEmployees(empRes.data);

      if (deptRes.data.length > 0 && !empDeptId) {
        setEmpDeptId(String(deptRes.data[0].id));
      }
      if (empRes.data.length > 0 && !selectedEmpEmail) {
        setSelectedEmpEmail(empRes.data[0].email);
      }
    } catch (err) {
      showMessage('error', err.response?.data?.detail || 'Failed to load directory data.');
    } finally {
      setLoading(false);
    }
  }, [empDeptId, selectedEmpEmail]);

  useEffect(() => {
    loadDirectoryData();
  }, [loadDirectoryData]);

  const handleCreateDepartment = async (e) => {
    e.preventDefault();
    setBanner({ type: '', text: '' });
    try {
      await axiosClient.post('/departments', {
        name: deptName.trim(),
        code: deptCode.trim().toUpperCase(),
      });
      setDeptName('');
      setDeptCode('');
      showMessage('success', 'Department created successfully.');
      loadDirectoryData();
    } catch (err) {
      showMessage('error', err.response?.data?.detail || 'Failed to create department.');
    }
  };

  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    setBanner({ type: '', text: '' });
    try {
      await axiosClient.post('/employees', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: empEmail.trim().toLowerCase(),
        departmentId: Number(empDeptId),
      });
      setFirstName('');
      setLastName('');
      setEmpEmail('');
      showMessage('success', 'Employee profile onboarded.');
      loadDirectoryData();
    } catch (err) {
      showMessage('error', err.response?.data?.detail || 'Failed to create employee.');
    }
  };

  const handleProvisionAccount = async (e) => {
    e.preventDefault();
    setBanner({ type: '', text: '' });
    try {
      await axiosClient.post('/auth/register', {
        username: username.trim(),
        email: selectedEmpEmail,
        password,
        role,
      });
      setUsername('');
      setPassword('');
      setRole('ROLE_EMPLOYEE');
      showMessage('success', `Login credentials provisioned for ${selectedEmpEmail} (${role}).`);
    } catch (err) {
      showMessage('error', err.response?.data?.detail || 'Failed to provision user account.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Directory & Access Control</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage departments, onboard employees, and provision role-based system credentials
        </p>
      </div>

      {banner.text && (
        <div
          className={`p-3 rounded-lg border text-sm ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Three Provisioning Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card 1: Create Department */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-3">1. New Department</h2>
          <form onSubmit={handleCreateDepartment} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department Name</label>
              <input
                type="text"
                required
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="e.g. Cloud Infrastructure"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Short Code</label>
              <input
                type="text"
                required
                maxLength={20}
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                placeholder="e.g. CLOUD"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm uppercase focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 px-4 bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Add Department
            </button>
          </form>
        </div>

        {/* Card 2: Onboard Employee */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-3">2. Onboard Employee</h2>
          <form onSubmit={handleCreateEmployee} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">First Name</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Last Name</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Corporate Email</label>
              <input
                type="email"
                required
                value={empEmail}
                onChange={(e) => setEmpEmail(e.target.value)}
                placeholder="jane.doe@company.com"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <select
                required
                value={empDeptId}
                onChange={(e) => setEmpDeptId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={departments.length === 0}
              className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Create Employee Profile
            </button>
          </form>
        </div>

        {/* Card 3: Provision User Credentials */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-3">3. Provision App Login</h2>
          <form onSubmit={handleProvisionAccount} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Link to Employee
              </label>
              <select
                required
                value={selectedEmpEmail}
                onChange={(e) => setSelectedEmpEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.email}>
                    {emp.firstName} {emp.lastName} ({emp.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Username</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="jane_doe"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">System Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                >
                  <option value="ROLE_EMPLOYEE">EMPLOYEE</option>
                  <option value="ROLE_TECHNICIAN">TECHNICIAN</option>
                  <option value="ROLE_ASSET_MANAGER">ASSET_MANAGER</option>
                  <option value="ROLE_ADMIN">ADMIN</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Temporary Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={employees.length === 0}
              className="w-full py-2 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Grant System Access
            </button>
          </form>
        </div>
      </div>

      {/* Employee Directory Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800">
            Employee Roster ({employees.length})
          </h3>
          <span className="text-xs text-slate-500">
            {departments.length} Active Departments
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 bg-slate-50/50">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4">Corporate Email</th>
                <th className="py-3 px-4">Department</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-500">
                    Loading employee directory...
                  </td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">#{emp.id}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {emp.firstName} {emp.lastName}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{emp.email}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 text-xs rounded bg-slate-100 text-slate-700 font-medium">
                        {emp.departmentName}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}