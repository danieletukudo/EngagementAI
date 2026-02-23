import React, { useEffect, useState } from 'react';
import { Users, UserCheck, UserX, TrendingUp, Clock, AlertCircle, ArrowUpRight } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../api';
import Layout from '../components/Layout';

const StatCard = ({ title, value, icon: Icon, trend, trendValue }) => (
  <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      <Icon size={16} className="text-muted-foreground" />
    </div>
    <div className="flex items-baseline gap-2">
      <h2 className="text-2xl font-bold tracking-tight">{value}</h2>
      {trendValue && (
        <span className="text-xs font-medium text-emerald-500 flex items-center">
          <ArrowUpRight size={12} className="mr-0.5" />
          {trendValue}
        </span>
      )}
    </div>
    <p className="text-xs text-muted-foreground mt-1">{trend}</p>
  </div>
);

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await api.get('/api/dashboard');
        setStats(response.data);
      } catch (error) {
        console.error("Failed to fetch dashboard data");
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const chartData = stats?.history || [
    { name: 'Mon', present: 0 },
    { name: 'Tue', present: 0 },
    { name: 'Wed', present: 0 },
    { name: 'Thu', present: 0 },
    { name: 'Fri', present: 0 },
    { name: 'Sat', present: 0 },
    { name: 'Sun', present: 0 },
  ];

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-[60vh]">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground text-sm">Overview of system performance and attendance metrics.</p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground bg-secondary/50 px-3 py-1.5 rounded-md border border-border">
            <Clock size={12} />
            <span>UPDATED: {new Date().toLocaleTimeString()}</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard 
            title="Total Members" 
            value={stats?.total_members || 0} 
            icon={Users} 
            trend="Registered in database"
            trendValue="+2.5%"
          />
          <StatCard 
            title="Present Today" 
            value={stats?.present_today || 0} 
            icon={UserCheck} 
            trend="Checked in successfully"
            trendValue="Active"
          />
          <StatCard 
            title="Absent Today" 
            value={stats?.absent_today || 0} 
            icon={UserX} 
            trend="Pending check-ins"
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart Section */}
          <div className="lg:col-span-2 bg-card border border-border rounded-lg p-6 shadow-sm">
            <h3 className="text-base font-semibold mb-6">Attendance Trends</h3>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    dy={10}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    dx={-10}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--popover))', 
                      borderColor: 'hsl(var(--border))', 
                      color: 'hsl(var(--popover-foreground))',
                      borderRadius: '6px',
                      fontSize: '12px'
                    }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                    cursor={{ stroke: 'hsl(var(--border))', strokeWidth: 1 }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="present" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#colorPresent)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div className="bg-card border border-border rounded-lg p-6 shadow-sm flex flex-col">
            <h3 className="text-base font-semibold mb-6">Live Feed</h3>
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4">
              {stats?.recent_attendance?.length > 0 ? (
                stats.recent_attendance.map((record, idx) => (
                  <div key={idx} className="flex items-start gap-3 pb-4 border-b border-border last:border-0 last:pb-0">
                    <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-secondary-foreground shrink-0">
                      {record.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-medium truncate">{record.name}</p>
                        <span className="text-[10px] font-mono text-muted-foreground">{record.timestamp}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 bg-secondary rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-emerald-500 rounded-full" 
                            style={{ width: `${record.confidence}%` }} 
                          />
                        </div>
                        <span className="text-[10px] font-mono text-muted-foreground">{record.confidence}%</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                  <AlertCircle size={24} className="mb-2 opacity-20" />
                  <p className="text-sm">No recent activity</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
