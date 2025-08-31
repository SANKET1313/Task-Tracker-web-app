// Global variables
let tasks = [];
let currentTaskId = null;
let sortConfig = { key: 'dueDate', direction: 'asc' };

// DOM Elements
const taskForm = document.getElementById('taskForm');
const taskTable = document.querySelector('#taskTable tbody');
const filterStatus = document.getElementById('filterStatus');
const filterPriority = document.getElementById('filterPriority');
const searchBox = document.getElementById('searchBox');
const fileUpload = document.getElementById('fileUpload');
const fileName = document.getElementById('fileName');
const taskModal = document.getElementById('taskModal');
const taskDetails = document.getElementById('taskDetails');
const closeModal = document.querySelector('.close');

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('dueDate').min = today;

  // Load tasks from localStorage
  tasks = JSON.parse(localStorage.getItem('tasks')) || [];
  renderTasks();
  updateSummary();

  taskForm.addEventListener('submit', handleFormSubmit);

  fileUpload.addEventListener('change', (e) => {
    fileName.textContent = e.target.files.length > 0 ? e.target.files[0].name : '';
  });

  closeModal.addEventListener('click', () => {
    taskModal.style.display = 'none';
  });

  window.addEventListener('click', (e) => {
    if (e.target === taskModal) {
      taskModal.style.display = 'none';
    }
  });
});

// Handle form submission
function handleFormSubmit(e) {
  e.preventDefault();
  
  try {
    const taskData = {
      id: currentTaskId || Date.now().toString(),
      name: document.getElementById('taskName').value,
      assignedTo: document.getElementById('assignedTo').value,
      priority: document.getElementById('priority').value,
      dueDate: document.getElementById('dueDate').value,
      status: document.getElementById('status').value,
      comments: document.getElementById('comments').value,
      createdAt: currentTaskId ? (tasks.find(t => t.id === currentTaskId) || {}).createdAt || new Date().toISOString() : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      attachments: []
    };

    const files = fileUpload.files;
    if (files.length > 0) {
      const file = files[0];
      const reader = new FileReader();

      reader.onload = function(e) {
        taskData.attachments.push({
          name: file.name,
          type: file.type,
          size: file.size,
          data: e.target.result.split(',')[1]
        });
        saveTask(taskData);
      };

      reader.onerror = function() {
        console.error("File could not be read.");
        alert("Error reading file.");
      };

      reader.readAsDataURL(file);
    } else {
      if (currentTaskId) {
        const existingTask = tasks.find(t => t.id === currentTaskId);
        taskData.attachments = (existingTask && existingTask.attachments) ? existingTask.attachments : [];
      }
      saveTask(taskData);
    }
  } catch (error) {
    console.error('Error preparing task data:', error);
    alert('Error saving task. Please check console for details.');
  }
}

// Save task to storage
function saveTask(task) {
  try {
    const index = tasks.findIndex(t => t.id === task.id);

    if (index !== -1) {
      // Update existing task
      tasks[index] = task;
    } else {
      // Add new task
      tasks.unshift(task);
    }
    
    localStorage.setItem('tasks', JSON.stringify(tasks));
    
    renderTasks();
    updateSummary();
    resetForm();
  } catch (error) {
    console.error('Error saving task:', error);
    alert('Error saving task. Please check console for details.');
  }
}

// Render tasks in the table
function renderTasks(tasksToRender = tasks) {
  try {
    console.log('Rendering tasks:', tasksToRender);
    const tbody = document.querySelector('#taskTable tbody');
    if (!tbody) {
      console.error('Task table body not found');
      return;
    }
    
    tbody.innerHTML = '';
    
    if (!tasksToRender || tasksToRender.length === 0) {
      const row = document.createElement('tr');
      row.innerHTML = '<td colspan="6" class="text-center">No tasks found</td>';
      tbody.appendChild(row);
      return;
    }
  
    tasksToRender.forEach(task => {
      try {
        const row = document.createElement('tr');
        
        // Format due date
        const dueDate = task.dueDate ? new Date(task.dueDate) : new Date();
        const formattedDate = dueDate.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
        
        // Create priority badge
        const priorityClass = task.priority ? task.priority.toLowerCase().replace(/\s+/g, '-') : '';
        
        // Create status badge
        const statusClass = task.status ? task.status.toLowerCase().replace(/\s+/g, '-') : '';
        
        // Create action buttons
        row.innerHTML = `
          <td>${task.name || task.taskName || 'Untitled Task'}</td>
          <td>${task.assignedTo || 'Unassigned'}</td>
          <td><span class="badge ${priorityClass}">${task.priority || 'Not Set'}</span></td>
          <td>${formattedDate}</td>
          <td><span class="badge status-${statusClass}">${task.status || 'Not Started'}</span></td>
          <td>
            <button onclick="viewTask('${task.id}')" class="btn-icon" title="View"><i class="fas fa-eye"></i></button>
            <button onclick="editTask('${task.id}')" class="btn-icon" title="Edit"><i class="fas fa-edit"></i></button>
            <button onclick="deleteTask('${task.id}')" class="btn-icon danger" title="Delete"><i class="fas fa-trash"></i></button>
          </td>
        `;
        
        tbody.appendChild(row);
      } catch (error) {
        console.error('Error rendering task:', task, error);
      }
    });
  } catch (error) {
    console.error('Error in renderTasks:', error);
  }
}

// Filter tasks based on filters
function filterTasks() {
  try {
    const statusFilter = filterStatus.value.toLowerCase();
    const priorityFilter = filterPriority.value.toLowerCase();
    const searchTerm = searchBox.value.toLowerCase();
    
    const filteredTasks = tasks.filter(task => {
      const matchesStatus = !statusFilter || (task.status && task.status.toLowerCase() === statusFilter);
      const matchesPriority = !priorityFilter || (task.priority && task.priority.toLowerCase() === priorityFilter);
      const matchesSearch = !searchTerm || 
        (task.name && task.name.toLowerCase().includes(searchTerm)) ||
        (task.assignedTo && task.assignedTo.toLowerCase().includes(searchTerm)) ||
        (task.comments && task.comments.toLowerCase().includes(searchTerm));
      
      return matchesStatus && matchesPriority && matchesSearch;
    });
    
    renderTasks(filteredTasks);
  } catch (error) {
    console.error('Error filtering tasks:', error);
  }
}

// Sort tasks
function sortTasks(key) {
  try {
    if (sortConfig.key === key) {
      sortConfig.direction = sortConfig.direction === 'asc' ? 'desc' : 'asc';
    } else {
      sortConfig.key = key;
      sortConfig.direction = 'asc';
    }
    
    tasks.sort((a, b) => {
      let valueA = a[sortConfig.key];
      let valueB = b[sortConfig.key];
      
      // Handle dates
      if (sortConfig.key === 'dueDate') {
        valueA = new Date(valueA).getTime();
        valueB = new Date(valueB).getTime();
      } else if (typeof valueA === 'string') {
        valueA = valueA.toLowerCase();
        valueB = valueB.toLowerCase();
      }
      
      if (valueA < valueB) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (valueA > valueB) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
    
    renderTasks();
  } catch (error) {
    console.error('Error sorting tasks:', error);
  }
}

// View task details
function viewTask(id) {
  try {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    const dueDate = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Not set';
    const priorityClass = task.priority ? task.priority.toLowerCase() : '';
    const statusClass = task.status ? task.status.toLowerCase().replace(/\s+/g, '-') : '';
    
    let attachmentsHtml = '';
    if (task.attachments && task.attachments.length > 0) {
      attachmentsHtml = `
        <div class="attachments">
          <h4>Attachments</h4>
          <ul>
            ${task.attachments.map(file => `
              <li>
                <i class="fas fa-paperclip"></i> 
                <a href="data:${file.type};base64,${file.data}" download="${file.name}">
                  ${file.name} (${formatFileSize(file.size)})
                </a>
              </li>
            `).join('')}
          </ul>
        </div>
      `;
    }
    
    taskDetails.innerHTML = `
      <div class="task-detail">
        <h3>${task.name || 'Untitled Task'}</h3>
        <p><strong>Assigned To:</strong> ${task.assignedTo || 'Unassigned'}</p>
        <p><strong>Priority:</strong> <span class="badge ${priorityClass}">${task.priority || 'Not Set'}</span></p>
        <p><strong>Due Date:</strong> ${dueDate}</p>
        <p><strong>Status:</strong> <span class="badge status-${statusClass}">${task.status || 'Not Started'}</span></p>
        ${task.comments ? `<p><strong>Comments:</strong><br>${task.comments}</p>` : ''}
        ${attachmentsHtml}
        <div class="task-meta">
          <small>Created: ${new Date(task.createdAt).toLocaleString()}</small><br>
          <small>Last Updated: ${new Date(task.updatedAt).toLocaleString()}</small>
        </div>
      </div>
    `;
    
    taskModal.style.display = 'block';
  } catch (error) {
    console.error('Error viewing task:', error);
  }
}

// Edit task
function editTask(id) {
  try {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    currentTaskId = task.id;
    
    // Fill the form with task data
    document.getElementById('taskName').value = task.name || '';
    document.getElementById('assignedTo').value = task.assignedTo || '';
    document.getElementById('priority').value = task.priority || '';
    document.getElementById('dueDate').value = task.dueDate || '';
    document.getElementById('status').value = task.status || 'Not Started';
    document.getElementById('comments').value = task.comments || '';
    
    // Update the submit button text
    const submitBtn = document.querySelector('#taskForm button[type="submit"]');
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="fas fa-save"></i> Update Task';
    }
    
    // Scroll to form
    document.getElementById('taskForm').scrollIntoView({ behavior: 'smooth' });
  } catch (error) {
    console.error('Error editing task:', error);
  }
}

// Delete task
function deleteTask(id) {
  if (confirm('Are you sure you want to delete this task?')) {
    try {
      tasks = tasks.filter(task => task.id !== id);
      localStorage.setItem('tasks', JSON.stringify(tasks));
      renderTasks();
      updateSummary();
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  }
}

// Reset form
function resetForm() {
  try {
    taskForm.reset();
    currentTaskId = null;
    fileUpload.value = '';
    fileName.textContent = '';
    const submitBtn = document.querySelector('#taskForm button[type="submit"]');
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="fas fa-plus"></i> Add Task';
    }
    // Set default status to 'Not Started'
    const statusSelect = document.getElementById('status');
    if (statusSelect) {
      statusSelect.value = 'Not Started';
    }
    // Set minimum date to today
    const today = new Date().toISOString().split('T')[0];
    const dueDateInput = document.getElementById('dueDate');
    if (dueDateInput) {
      dueDateInput.min = today;
    }
  } catch (error) {
    console.error('Error resetting form:', error);
  }
}

// Clear form
function clearForm() {
  if (confirm('Are you sure you want to clear the form? Any unsaved changes will be lost.')) {
    resetForm();
  }
}

// Update summary statistics
function updateSummary() {
  try {
    console.log('Updating summary...');
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(task => task.status && task.status === 'Completed').length;
    const inProgressTasks = tasks.filter(task => task.status && task.status === 'In Progress').length;
    const highPriorityTasks = tasks.filter(task => task.priority && task.priority === 'High').length;
    
    console.log('Summary values:', { totalTasks, completedTasks, inProgressTasks, highPriorityTasks });
    
    // Safely update the DOM elements
    const updateElement = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
      else console.error(`Element with ID '${id}' not found`);
    };
    
    updateElement('totalTasks', totalTasks);
    updateElement('completedTasks', completedTasks);
    updateElement('inProgressTasks', inProgressTasks);
    updateElement('highPriorityTasks', highPriorityTasks);
    
    console.log('Summary updated successfully');
  } catch (error) {
    console.error('Error in updateSummary:', error);
  }
}

// Export tasks to JSON file
function exportTasks() {
  try {
    const dataStr = JSON.stringify(tasks, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `tasks-${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  } catch (error) {
    console.error('Error exporting tasks:', error);
    alert('Error exporting tasks. Please check console for details.');
  }
}

// Import tasks from JSON file
function importTasks(event) {
  try {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        const importedTasks = JSON.parse(e.target.result);
        
        if (!Array.isArray(importedTasks)) {
          throw new Error('Invalid file format. Expected an array of tasks.');
        }
        
        if (confirm(`Import ${importedTasks.length} task(s)? This will add to your existing tasks.`)) {
          // Merge with existing tasks, avoiding duplicates by ID
          const existingIds = new Set(tasks.map(t => t.id));
          const newTasks = importedTasks.filter(t => !existingIds.has(t.id));
          
          tasks = [...tasks, ...newTasks];
          localStorage.setItem('tasks', JSON.stringify(tasks));
          renderTasks();
          updateSummary();
          
          alert(`Successfully imported ${newTasks.length} new task(s).`);
        }
      } catch (error) {
        console.error('Error parsing imported file:', error);
        alert('Error importing tasks. Please make sure you selected a valid JSON file.');
      }
    };
    
    reader.readAsText(file);
    // Reset the file input
    event.target.value = '';
  } catch (error) {
    console.error('Error importing tasks:', error);
    alert('Error importing tasks. Please check console for details.');
  }
}

// Format file size
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
