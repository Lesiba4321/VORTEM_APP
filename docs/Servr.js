// script.js
// API endpoints (in a real app, these would be your server endpoints)
const API_BASE = 'http://localhost:3001/api'; // Update with your server URL

// Global chart references
let progressChart, engagementChart, departmentChart, timelineChart;

document.addEventListener('DOMContentLoaded', function() {
    // Initialize charts with empty data
    initCharts();
    
    // Set up event listeners
    document.getElementById('company-select').addEventListener('change', updateDashboard);
    document.getElementById('time-filter').addEventListener('change', updateDashboard);
    document.getElementById('department-filter').addEventListener('change', updateDashboard);
    
    // Tab functionality
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            tabButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            const tab = this.getAttribute('data-tab');
            switchTab(tab);
        });
    });
    
    // Navigation functionality
    const navLinks = document.querySelectorAll('.nav-links a');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const page = this.getAttribute('data-page');
            navigateTo(page);
        });
    });
    
    // Mobile menu toggle
    document.querySelector('.mobile-menu-btn').addEventListener('click', function() {
        document.querySelector('.nav-links').classList.toggle('active');
    });
    
    // Load companies and initial data
    loadCompanies();
});

function initCharts() {
    // Progress Chart
    const progressCtx = document.getElementById('progressChart').getContext('2d');
    progressChart = new Chart(progressCtx, {
        type: 'doughnut',
        data: {
            labels: ['Completed', 'In Progress', 'Not Started'],
            datasets: [{
                data: [0, 0, 0],
                backgroundColor: [
                    '#4CAF50',
                    '#FF9800',
                    '#F44336'
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#f0f5ff'
                    }
                },
                title: {
                    display: true,
                    text: 'Training Completion Status',
                    color: '#f0f5ff',
                    font: {
                        size: 16
                    }
                }
            }
        }
    });
    
    // Engagement Chart
    const engagementCtx = document.getElementById('engagementChart').getContext('2d');
    engagementChart = new Chart(engagementCtx, {
        type: 'bar',
        data: {
            labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
            datasets: [
                {
                    label: 'Document Views',
                    data: [0, 0, 0, 0],
                    backgroundColor: '#0038a8'
                },
                {
                    label: 'Video Views',
                    data: [0, 0, 0, 0],
                    backgroundColor: '#ffaa00'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#f0f5ff'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: '#f0f5ff'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#f0f5ff'
                    }
                },
                title: {
                    display: true,
                    text: 'Weekly Engagement',
                    color: '#f0f5ff',
                    font: {
                        size: 16
                    }
                }
            }
        }
    });
    
    // Department Chart
    const departmentCtx = document.getElementById('departmentChart').getContext('2d');
    departmentChart = new Chart(departmentCtx, {
        type: 'pie',
        data: {
            labels: ['Logistics', 'Manufacturing', 'Engineering', 'Administration'],
            datasets: [{
                data: [0, 0, 0, 0],
                backgroundColor: [
                    '#0038a8',
                    '#ffaa00',
                    '#00d4ff',
                    '#4CAF50'
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#f0f5ff'
                    }
                },
                title: {
                    display: true,
                    text: 'Participation by Department',
                    color: '#f0f5ff',
                    font: {
                        size: 16
                    }
                }
            }
        }
    });
    
    // Timeline Chart
    const timelineCtx = document.getElementById('timelineChart').getContext('2d');
    timelineChart = new Chart(timelineCtx, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
            datasets: [{
                label: 'Completion Rate',
                data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                borderColor: '#ffaa00',
                backgroundColor: 'rgba(255, 170, 0, 0.1)',
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        color: '#f0f5ff',
                        callback: function(value) {
                            return value + '%';
                        }
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: '#f0f5ff'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#f0f5ff'
                    }
                },
                title: {
                    display: true,
                    text: 'Progress Over Time',
                    color: '#f0f5ff',
                    font: {
                        size: 16
                    }
                }
            }
        }
    });
}

async function loadCompanies() {
    try {
        const response = await fetch(`${API_BASE}/companies`);
        const companies = await response.json();
        
        const companySelect = document.getElementById('company-select');
        companySelect.innerHTML = '<option value="">-- Select a Company --</option>';
        
        companies.forEach(company => {
            const option = document.createElement('option');
            option.value = company.id;
            option.textContent = company.name;
            companySelect.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading companies:', error);
        showNotification('Failed to load companies');
    }
}

async function updateDashboard() {
    const companyId = document.getElementById('company-select').value;
    const timePeriod = document.getElementById('time-filter').value;
    const department = document.getElementById('department-filter').value;
    
    if (!companyId) {
        clearData();
        return;
    }
    
    showLoading(true);
    
    try {
        // Fetch stats
        const statsResponse = await fetch(`${API_BASE}/analytics/${companyId}?period=${timePeriod}&department=${department}`);
        if (!statsResponse.ok) throw new Error('Failed to fetch stats');
        const stats = await statsResponse.json();
        updateStats(stats);
        
        // Fetch chart data
        const chartsResponse = await fetch(`${API_BASE}/charts/${companyId}?period=${timePeriod}&department=${department}`);
        if (!chartsResponse.ok) throw new Error('Failed to fetch charts');
        const charts = await chartsResponse.json();
        updateCharts(charts);
        
        // Fetch employee data
        const employeesResponse = await fetch(`${API_BASE}/employees/${companyId}?period=${timePeriod}&department=${department}`);
        if (!employeesResponse.ok) throw new Error('Failed to fetch employees');
        const employees = await employeesResponse.json();
        updateEmployeeTable(employees);
        
        showNotification('Data updated successfully');
    } catch (error) {
        console.error('Error fetching data:', error);
        showNotification('Failed to load data. Using demo data.');
        
        // Fallback to demo data
        const demoData = generateDemoData();
        updateStats(demoData.stats);
        updateCharts(demoData.charts);
        updateEmployeeTable(demoData.employees);
    } finally {
        showLoading(false);
    }
}

function generateDemoData() {
    // This function generates demo data as a fallback
    const employees = [
        { name: 'John Smith', department: 'Logistics', document: true, video: true, lastActivity: '2023-10-15', status: 'complete' },
        { name: 'Sarah Johnson', department: 'Manufacturing', document: true, video: false, lastActivity: '2023-10-12', status: 'incomplete' },
        { name: 'Michael Brown', department: 'Engineering', document: true, video: true, lastActivity: '2023-10-18', status: 'complete' },
        { name: 'Emily Davis', department: 'Administration', document: false, video: false, lastActivity: '2023-09-28', status: 'incomplete' },
        { name: 'Robert Wilson', department: 'Logistics', document: true, video: true, lastActivity: '2023-10-16', status: 'complete' }
    ];
    
    const totalEmployees = employees.length;
    const documentsViewed = employees.filter(emp => emp.document).length;
    const videosViewed = employees.filter(emp => emp.video).length;
    const completionRate = employees.filter(emp => emp.status === 'complete').length;
    
    return {
        stats: {
            totalEmployees,
            documentsViewed: Math.round((documentsViewed / totalEmployees) * 100),
            videosViewed: Math.round((videosViewed / totalEmployees) * 100),
            completionRate: Math.round((completionRate / totalEmployees) * 100)
        },
        charts: {
            progress: [completionRate, documentsViewed - completionRate, totalEmployees - documentsViewed],
            engagement: {
                documents: [65, 59, 80, 81],
                videos: [45, 48, 60, 72]
            },
            department: [35, 25, 20, 20],
            timeline: [15, 22, 28, 35, 40, 45, 48, 52, 55, 58]
        },
        employees: employees
    };
}

function updateStats(stats) {
    document.getElementById('total-employees').textContent = stats.totalEmployees;
    document.getElementById('documents-viewed').textContent = stats.documentsViewed + '%';
    document.getElementById('videos-viewed').textContent = stats.videosViewed + '%';
    document.getElementById('completion-rate').textContent = stats.completionRate + '%';
}

function updateCharts(charts) {
    progressChart.data.datasets[0].data = charts.progress;
    progressChart.update();
    
    engagementChart.data.datasets[0].data = charts.engagement.documents;
    engagementChart.data.datasets[1].data = charts.engagement.videos;
    engagementChart.update();
    
    departmentChart.data.datasets[0].data = charts.department;
    departmentChart.update();
    
    timelineChart.data.datasets[0].data = charts.timeline;
    timelineChart.update();
}

function updateEmployeeTable(employees) {
    const tableBody = document.querySelector('#employee-table tbody');
    tableBody.innerHTML = '';
    
    employees.forEach(employee => {
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>${employee.name}</td>
            <td>${employee.department}</td>
            <td>${employee.document ? '<i class="fas fa-check-circle" style="color: #4CAF50;"></i> Yes' : '<i class="fas fa-times-circle" style="color: #F44336;"></i> No'}</td>
            <td>${employee.video ? '<i class="fas fa-check-circle" style="color: #4CAF50;"></i> Yes' : '<i class="fas fa-times-circle" style="color: #F44336;"></i> No'}</td>
            <td>${employee.lastActivity}</td>
            <td><span class="status-indicator status-${employee.status}"></span> ${employee.status.charAt(0).toUpperCase() + employee.status.slice(1)}</td>
        `;
        
        tableBody.appendChild(row);
    });
}

function clearData() {
    document.getElementById('total-employees').textContent = '--';
    document.getElementById('documents-viewed').textContent = '--%';
    document.getElementById('videos-viewed').textContent = '--%';
    document.getElementById('completion-rate').textContent = '--%';
    
    const tableBody = document.querySelector('#employee-table tbody');
    tableBody.innerHTML = '';
    
    // Reset charts to empty state
    progressChart.data.datasets[0].data = [0, 0, 0];
    progressChart.update();
    
    engagementChart.data.datasets[0].data = [0, 0, 0, 0];
    engagementChart.data.datasets[1].data = [0, 0, 0, 0];
    engagementChart.update();
    
    departmentChart.data.datasets[0].data = [0, 0, 0, 0];
    departmentChart.update();
    
    timelineChart.data.datasets[0].data = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    timelineChart.update();
}

function showLoading(show) {
    document.getElementById('charts-loader').style.display = show ? 'block' : 'none';
    document.getElementById('table-loader').style.display = show ? 'block' : 'none';
    document.getElementById('charts-container').style.opacity = show ? '0.5' : '1';
    document.getElementById('table-container').style.opacity = show ? '0.5' : '1';
}

function showNotification(message) {
    const notification = document.getElementById('notification');
    const notificationText = document.getElementById('notification-text');
    
    notificationText.textContent = message;
    notification.classList.add('show');
    
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

function switchTab(tab) {
    // In a real application, you would load different content based on the tab
    showNotification(`Switched to ${tab.replace('-', ' ')} tab`);
}

function navigateTo(page) {
    // Close mobile menu if open
    document.querySelector('.nav-links').classList.remove('active');
    
    // Update active navigation link
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-page') === page) {
            link.classList.add('active');
        }
    });
    
    // Handle different pages
    switch(page) {
        case 'dashboard':
            // Already on dashboard
            showNotification('Dashboard loaded');
            break;
        case 'analytics':
            showNotification('Analytics page would load here');
            break;
        case 'reports':
            showNotification('Reports page would load here');
            break;
        case 'settings':
            showNotification('Settings page would load here');
            break;
        case 'logout':
            if (confirm('Are you sure you want to logout?')) {
                showNotification('Logging out...');
                // In a real application, you would redirect to logout URL
                setTimeout(() => {
                    alert('You have been logged out successfully.');
                }, 1000);
            }
            break;
    }
}