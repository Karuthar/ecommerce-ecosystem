export default function AdminPage() {
  return (
    <div className="dashboard">
      <h1>📊 Dashboard</h1>
      <p>Welcome to the FINJE admin panel!</p>
      
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Orders</h3>
          <p className="stat-number">0</p>
          <span className="stat-label">Today</span>
        </div>
        <div className="stat-card">
          <h3>Revenue</h3>
          <p className="stat-number">$0.00</p>
          <span className="stat-label">This month</span>
        </div>
        <div className="stat-card">
          <h3>Users</h3>
          <p className="stat-number">0</p>
          <span className="stat-label">Total registered</span>
        </div>
        <div className="stat-card">
          <h3>Products</h3>
          <p className="stat-number">0</p>
          <span className="stat-label">Active listings</span>
        </div>
      </div>

      <div className="recent-activity">
        <h2>Recent Activity</h2>
        <p className="empty-state">No recent activity to display.</p>
      </div>
    </div>
  );
}