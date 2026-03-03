// =================== FIREBASE IMPORTS ===================
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  sendPasswordResetEmail 
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  doc,
  query,
  orderBy 
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

// =================== FIREBASE CONFIG ===================
const firebaseConfig = {
  apiKey: "AIzaSyBOmZh4AREfP75erXwAqaQvneChjIrnFMI",
  authDomain: "expense-tracker-158c6.firebaseapp.com",
  projectId: "expense-tracker-158c6",
  storageBucket: "expense-tracker-158c6.firebasestorage.app",
  messagingSenderId: "812814987844",
  appId: "1:812814987844:web:7c3222829a570132edc211"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// =================== DOM ELEMENTS ===================
const loadingOverlay = document.getElementById("loading-overlay");
const authContainer = document.getElementById("auth-container");
const appContainer = document.getElementById("app-container");
const authError = document.getElementById("auth-error");
const userEmailDisplay = document.getElementById("user-email");

// Auth forms
const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");
const forgotPasswordForm = document.getElementById("forgot-password-form");
const authTabs = document.querySelectorAll(".auth-tab");
const authSuccess = document.getElementById("auth-success");
const forgotPasswordLink = document.getElementById("forgot-password-link");
const backToLoginLink = document.getElementById("back-to-login-link");

// App elements
const expenseForm = document.getElementById("expense-form");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const notesInput = document.getElementById("notes");
const submitBtn = document.getElementById("submit-btn");

const expenseTableBody = document.getElementById("expense-table-body");
const totalExpensesEl = document.getElementById("total-expenses");
const categoryList = document.getElementById("category-list");

const filterCategory = document.getElementById("filter-category");
const filterDate = document.getElementById("filter-date");
const clearFiltersBtn = document.getElementById("clear-filters");

const darkModeToggle = document.getElementById("dark-mode-toggle");
const logoutBtn = document.getElementById("logout-btn");

// =================== STATE ===================
let expenses = [];
let editId = null; // Firestore document ID for editing
let currentUser = null;
let categoryChart, monthlyChart;

// =================== DARK MODE ===================
const THEME_KEY = "darkMode";

(function initTheme() {
  if (localStorage.getItem(THEME_KEY) === "enabled") {
    document.body.classList.add("dark");
    darkModeToggle.textContent = "☀️";
  } else {
    darkModeToggle.textContent = "🌙";
  }
})();

darkModeToggle.addEventListener("click", () => {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem(THEME_KEY, isDark ? "enabled" : "disabled");
  darkModeToggle.textContent = isDark ? "☀️" : "🌙";
  
  // Re-render charts with updated colors for dark/light mode
  updateCharts();
});

// =================== AUTH UI FUNCTIONS ===================
function showAuthError(message) {
  authError.textContent = message;
  authError.classList.add("show");
  authSuccess.classList.remove("show");
}

function hideAuthError() {
  authError.classList.remove("show");
}

function showAuthSuccess(message) {
  authSuccess.textContent = message;
  authSuccess.classList.add("show");
  authError.classList.remove("show");
}

function hideAuthSuccess() {
  authSuccess.classList.remove("show");
}

// Tab switching
authTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    const tabName = tab.dataset.tab;
    
    authTabs.forEach(t => t.classList.remove("active"));
    tab.classList.add("active");

    document.querySelectorAll(".auth-form").forEach(form => {
      form.classList.remove("active");
    });

    if (tabName === "login") {
      loginForm.classList.add("active");
    } else {
      signupForm.classList.add("active");
    }

    hideAuthError();
    hideAuthSuccess();
  });
});

// Forgot Password Link - Show forgot password form
forgotPasswordLink.addEventListener("click", (e) => {
  e.preventDefault();
  loginForm.classList.remove("active");
  forgotPasswordForm.classList.add("active");
  authTabs.forEach(t => t.classList.remove("active"));
  hideAuthError();
  hideAuthSuccess();
});

// Back to Login Link
backToLoginLink.addEventListener("click", (e) => {
  e.preventDefault();
  forgotPasswordForm.classList.remove("active");
  loginForm.classList.add("active");
  authTabs.forEach(t => t.classList.remove("active"));
  document.querySelector('[data-tab="login"]').classList.add("active");
  hideAuthError();
  hideAuthSuccess();
});

// =================== AUTH FUNCTIONS ===================

// Sign Up
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideAuthError();

  const email = document.getElementById("signup-email").value;
  const password = document.getElementById("signup-password").value;
  const confirm = document.getElementById("signup-confirm").value;

  if (password !== confirm) {
    showAuthError("Passwords do not match!");
    return;
  }

  const btn = document.getElementById("signup-btn");
  btn.disabled = true;
  btn.textContent = "Creating Account...";

  try {
    await createUserWithEmailAndPassword(auth, email, password);
    signupForm.reset();
  } catch (error) {
    showAuthError(getErrorMessage(error.code));
  } finally {
    btn.disabled = false;
    btn.textContent = "Create Account";
  }
});

// Login
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideAuthError();
  hideAuthSuccess();

  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;

  const btn = document.getElementById("login-btn");
  btn.disabled = true;
  btn.textContent = "Logging in...";

  try {
    await signInWithEmailAndPassword(auth, email, password);
    loginForm.reset();
  } catch (error) {
    showAuthError(getErrorMessage(error.code));
  } finally {
    btn.disabled = false;
    btn.textContent = "Login";
  }
});

// Forgot Password
forgotPasswordForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideAuthError();
  hideAuthSuccess();

  const email = document.getElementById("forgot-email").value;
  const btn = document.getElementById("forgot-btn");

  btn.disabled = true;
  btn.textContent = "Sending...";

  try {
    await sendPasswordResetEmail(auth, email);
    forgotPasswordForm.reset();
    showAuthSuccess("Password reset link sent! Check your email inbox (and spam folder).");
  } catch (error) {
    showAuthError(getErrorMessage(error.code));
  } finally {
    btn.disabled = false;
    btn.textContent = "Send Reset Link";
  }
});

// Logout
logoutBtn.addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    alert("Error logging out: " + error.message);
  }
});

// Error message helper
function getErrorMessage(code) {
  switch (code) {
    case "auth/email-already-in-use":
      return "This email is already registered. Please login.";
    case "auth/invalid-email":
      return "Invalid email address.";
    case "auth/weak-password":
      return "Password should be at least 6 characters.";
    case "auth/user-not-found":
      return "No account found with this email.";
    case "auth/wrong-password":
      return "Incorrect password.";
    case "auth/invalid-credential":
      return "Invalid email or password.";
    case "auth/too-many-requests":
      return "Too many failed attempts. Please try again later.";
    default:
      return "An error occurred. Please try again.";
  }
}

// =================== AUTH STATE LISTENER ===================
onAuthStateChanged(auth, async (user) => {
  loadingOverlay.style.display = "none";

  if (user) {
    // User is logged in
    currentUser = user;
    authContainer.style.display = "none";
    appContainer.style.display = "block";
    userEmailDisplay.textContent = `Logged in as: ${user.email}`;
    
    // Load expenses from Firestore
    await loadExpenses();
    updateUI();
  } else {
    // User is logged out
    currentUser = null;
    authContainer.style.display = "flex";
    appContainer.style.display = "none";
    expenses = [];
  }
});

// =================== FIRESTORE FUNCTIONS ===================

// Get reference to user's expenses collection
function getExpensesCollection() {
  return collection(db, "users", currentUser.uid, "expenses");
}

// Load all expenses from Firestore
async function loadExpenses() {
  try {
    const expensesRef = getExpensesCollection();
    const q = query(expensesRef, orderBy("date", "desc"));
    const snapshot = await getDocs(q);
    
    expenses = snapshot.docs.map(doc => ({
      id: doc.id,  // Firestore document ID
      ...doc.data()
    }));
  } catch (error) {
    console.error("Error loading expenses:", error);
    alert("Error loading expenses. Please refresh the page.");
  }
}

// Add new expense to Firestore
async function addExpense(expense) {
  try {
    const docRef = await addDoc(getExpensesCollection(), expense);
    return docRef.id;
  } catch (error) {
    console.error("Error adding expense:", error);
    throw error;
  }
}

// Update expense in Firestore
async function updateExpense(id, expense) {
  try {
    const docRef = doc(db, "users", currentUser.uid, "expenses", id);
    await updateDoc(docRef, expense);
  } catch (error) {
    console.error("Error updating expense:", error);
    throw error;
  }
}

// Delete expense from Firestore
async function deleteExpense(id) {
  try {
    const docRef = doc(db, "users", currentUser.uid, "expenses", id);
    await deleteDoc(docRef);
  } catch (error) {
    console.error("Error deleting expense:", error);
    throw error;
  }
}

// =================== EXPENSE FORM HANDLING ===================
expenseForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const amount = parseFloat(amountInput.value);
  const category = categoryInput.value;
  const date = dateInput.value;
  const notes = notesInput.value.trim();

  if (isNaN(amount) || amount <= 0) {
    alert("Please enter a valid amount.");
    return;
  }
  if (!category) {
    alert("Please select a category.");
    return;
  }
  if (!date) {
    alert("Please select a date.");
    return;
  }

  const expense = { amount, category, date, notes };

  submitBtn.disabled = true;
  submitBtn.textContent = editId ? "Updating..." : "Adding...";

  try {
    if (editId) {
      // Update existing expense
      await updateExpense(editId, expense);
      const index = expenses.findIndex(exp => exp.id === editId);
      if (index !== -1) {
        expenses[index] = { id: editId, ...expense };
      }
      editId = null;
      submitBtn.textContent = "Add Expense";
    } else {
      // Add new expense
      const id = await addExpense(expense);
      expenses.unshift({ id, ...expense });
    }

    expenseForm.reset();
    updateUI();
  } catch (error) {
    alert("Error saving expense. Please try again.");
  } finally {
    submitBtn.disabled = false;
    if (!editId) submitBtn.textContent = "Add Expense";
  }
});

// =================== FILTERS ===================
filterCategory.addEventListener("change", updateUI);
filterDate.addEventListener("change", updateUI);
clearFiltersBtn.addEventListener("click", () => {
  filterCategory.value = "All";
  filterDate.value = "";
  updateUI();
});

// =================== UI UPDATE FUNCTIONS ===================
function updateUI() {
  renderTable();
  updateDashboard();
  updateCharts();
}

function getFilteredExpenses() {
  let result = [...expenses];

  if (filterCategory.value !== "All") {
    result = result.filter(exp => exp.category === filterCategory.value);
  }

  if (filterDate.value) {
    const target = filterDate.value;
    result = result.filter(exp => exp.date.slice(0, 7) === target);
  }

  return result;
}

function renderTable() {
  expenseTableBody.innerHTML = "";

  const filteredExpenses = getFilteredExpenses();

  if (filteredExpenses.length === 0) {
    expenseTableBody.innerHTML = `
      <tr>
        <td colspan="5" style="color: #888; font-style: italic;">
          No expenses found. Add your first expense above!
        </td>
      </tr>
    `;
    return;
  }

  filteredExpenses.forEach(exp => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>₹${exp.amount.toFixed(2)}</td>
      <td>${exp.category}</td>
      <td>${exp.date}</td>
      <td>${exp.notes || "-"}</td>
      <td>
        <button class="edit-btn">Edit</button>
        <button class="delete-btn">Delete</button>
      </td>
    `;

    // Edit button
    tr.querySelector(".edit-btn").addEventListener("click", () => {
      amountInput.value = exp.amount;
      categoryInput.value = exp.category;
      dateInput.value = exp.date;
      notesInput.value = exp.notes || "";
      editId = exp.id;
      submitBtn.textContent = "Update Expense";
      amountInput.focus();
    });

    // Delete button
    tr.querySelector(".delete-btn").addEventListener("click", async () => {
      if (confirm("Delete this expense?")) {
        try {
          await deleteExpense(exp.id);
          expenses = expenses.filter(e => e.id !== exp.id);
          updateUI();
        } catch (error) {
          alert("Error deleting expense. Please try again.");
        }
      }
    });

    expenseTableBody.appendChild(tr);
  });
}

function updateDashboard() {
  const total = expenses.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);
  totalExpensesEl.textContent = `₹${total.toFixed(2)}`;

  categoryList.innerHTML = "";
  const categories = {};
  expenses.forEach(exp => {
    categories[exp.category] = (categories[exp.category] || 0) + (Number(exp.amount) || 0);
  });

  if (Object.keys(categories).length === 0) {
    categoryList.innerHTML = "<li style='color: #888;'>No data yet</li>";
    return;
  }

  Object.entries(categories).forEach(([cat, amt]) => {
    const li = document.createElement("li");
    li.textContent = `${cat}: ₹${amt.toFixed(2)}`;
    categoryList.appendChild(li);
  });
}

function updateCharts() {
  if (typeof Chart === "undefined") return;

  if (categoryChart) categoryChart.destroy();
  if (monthlyChart) monthlyChart.destroy();

  // Category Chart
  const categoryTotals = {};
  expenses.forEach(exp => {
    categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + (Number(exp.amount) || 0);
  });

  const catLabels = Object.keys(categoryTotals);
  const catValues = Object.values(categoryTotals);

  const ctx1 = document.getElementById("categoryChart").getContext("2d");
  categoryChart = new Chart(ctx1, {
    type: "pie",
    data: {
      labels: catLabels.length ? catLabels : ["No Data"],
      datasets: [{
        data: catValues.length ? catValues : [1],
        backgroundColor: catLabels.length 
          ? ["#3498db", "#e74c3c", "#2ecc71", "#f1c40f", "#9b59b6"]
          : ["#ddd"]
      }]
    },
    options: {
      plugins: {
        legend: {
          labels: {
            color: document.body.classList.contains("dark") ? "#f4f4f4" : "#333"
          }
        }
      }
    }
  });

  // Monthly Chart
  const monthlyTotals = {};
  expenses.forEach(exp => {
    const month = exp.date.slice(0, 7);
    monthlyTotals[month] = (monthlyTotals[month] || 0) + (Number(exp.amount) || 0);
  });

  const monthLabels = Object.keys(monthlyTotals).sort();
  const monthValues = monthLabels.map(m => monthlyTotals[m]);

  const ctx2 = document.getElementById("monthlyChart").getContext("2d");
  monthlyChart = new Chart(ctx2, {
    type: "bar",
    data: {
      labels: monthLabels.length ? monthLabels : ["No Data"],
      datasets: [{
        label: "Expenses",
        data: monthValues.length ? monthValues : [0],
        backgroundColor: "#3498db"
      }]
    },
    options: {
      scales: {
        y: { 
          beginAtZero: true,
          ticks: {
            color: document.body.classList.contains("dark") ? "#f4f4f4" : "#333"
          }
        },
        x: {
          ticks: {
            color: document.body.classList.contains("dark") ? "#f4f4f4" : "#333"
          }
        }
      },
      plugins: {
        legend: {
          labels: {
            color: document.body.classList.contains("dark") ? "#f4f4f4" : "#333"
          }
        }
      }
    }
  });
}