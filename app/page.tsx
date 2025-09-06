"use client"

import { useState, useEffect, useMemo } from "react"
import { initializeApp, getApps, getApp } from "firebase/app"
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth"
import { getFirestore, collection, onSnapshot, query, orderBy, addDoc, serverTimestamp } from "firebase/firestore"

const firebaseConfig = {
  apiKey: "AIzaSyCIjqb--3gLaKv2YvYebPBIf0QDwRN90LE",
  authDomain: "digital-ledger-e2ef5.firebaseapp.com",
  projectId: "digital-ledger-e2ef5",
  storageBucket: "digital-ledger-e2ef5.firebasestorage.app",
  messagingSenderId: "464822838140",
  appId: "1:464822838140:web:5b54d77d31e62b1a8d7af9",
  measurementId: "G-5RB0QJLGYJ",
}

const hasFirebaseConfig = true

// Demo data for when Firebase is not configured
const demoCustomers = [
  {
    id: "1",
    name: "Rajesh Kumar",
    phone: "+91 98765 43210",
    details: "Local grocery store owner",
    createdAt: new Date(),
  },
  {
    id: "2",
    name: "Priya Sharma",
    phone: "+91 87654 32109",
    details: "Neighbor - Apartment 4B",
    createdAt: new Date(),
  },
  { id: "3", name: "Amit Singh", phone: "+91 76543 21098", details: "Friend from college", createdAt: new Date() },
]

const demoTransactions = [
  { id: "1", customerId: "1", amount: 5000, reason: "Groceries advance", type: "credit", date: new Date() },
  { id: "2", customerId: "1", amount: 2000, reason: "Partial payment", type: "debit", date: new Date() },
  { id: "3", customerId: "2", amount: 1500, reason: "Emergency loan", type: "credit", date: new Date() },
  { id: "4", customerId: "3", amount: 3000, reason: "Business investment", type: "credit", date: new Date() },
  { id: "5", customerId: "3", amount: 1000, reason: "Monthly installment", type: "debit", date: new Date() },
]

const appId = firebaseConfig.projectId || "udhaar-manager"
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp()
const auth = getAuth(app)
const db = getFirestore(app)

// --- SVG Icons ---
const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
)
const UserGroupIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.653-.124-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.653.124-1.283.356-1.857m0 0a3.004 3.004 0 014.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
    />
  </svg>
)
const ArrowUpIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className="h-6 w-6 text-red-400"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
  </svg>
)
const ArrowDownIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className="h-6 w-6 text-green-400"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7-7m0 0l-7 7m7-7v18" />
  </svg>
)
const BackIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
  </svg>
)
const RupeeIcon = ({ className }) => <span className={`font-semibold ${className}`}>₹</span>

// --- Main App Component ---
function App() {
  const [user, setUser] = useState(hasFirebaseConfig ? null : { uid: "demo-user" })
  const [customers, setCustomers] = useState(hasFirebaseConfig ? [] : demoCustomers)
  const [transactions, setTransactions] = useState(hasFirebaseConfig ? [] : demoTransactions)
  const [view, setView] = useState("dashboard")
  const [selectedCustomerId, setSelectedCustomerId] = useState(null)
  const [loading, setLoading] = useState(hasFirebaseConfig)
  const [isCustomerFormOpen, setIsCustomerFormOpen] = useState(false)
  const [isTransactionFormOpen, setIsTransactionFormOpen] = useState(false)
  const [authError, setAuthError] = useState(null)

  useEffect(() => {
    if (hasFirebaseConfig && auth) {
      const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
        if (currentUser) {
          setUser(currentUser)
          setAuthError(null)
        } else {
          try {
            await signInAnonymously(auth)
          } catch (error) {
            console.error("Error signing in anonymously:", error)
            setAuthError(error.message)
            setUser({ uid: "demo-user" })
            setCustomers(demoCustomers)
            setTransactions(demoTransactions)
            setLoading(false)
          }
        }
      })
      return () => unsubscribe()
    } else {
      // Demo mode - simulate loading
      setTimeout(() => setLoading(false), 1000)
    }
  }, [])

  useEffect(() => {
    if (hasFirebaseConfig && user && db) {
      setLoading(true)
      const customerQuery = query(collection(db, `artifacts/${appId}/users/${user.uid}/customers`), orderBy("name"))
      const unsubscribeCustomers = onSnapshot(
        customerQuery,
        (snapshot) => {
          const customersData = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
          setCustomers(customersData)
        },
        (error) => console.error("Error fetching customers:", error),
      )

      const transactionQuery = query(
        collection(db, `artifacts/${appId}/users/${user.uid}/transactions`),
        orderBy("date", "desc"),
      )
      const unsubscribeTransactions = onSnapshot(
        transactionQuery,
        (snapshot) => {
          const transactionsData = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
          setTransactions(transactionsData)
          setLoading(false)
        },
        (error) => {
          console.error("Error fetching transactions:", error)
          setLoading(false)
        },
      )

      return () => {
        unsubscribeCustomers()
        unsubscribeTransactions()
      }
    }
  }, [user])

  const customerBalances = useMemo(() => {
    const balances = {}
    customers.forEach((c) => (balances[c.id] = 0))
    transactions.forEach((t) => {
      if (balances[t.customerId] !== undefined) {
        if (t.type === "credit") {
          balances[t.customerId] += t.amount
        } else {
          balances[t.customerId] -= t.amount
        }
      }
    })
    return balances
  }, [customers, transactions])

  const dashboardStats = useMemo(() => {
    const totalGiven = transactions.filter((t) => t.type === "credit").reduce((sum, t) => sum + t.amount, 0)
    const totalReceived = transactions.filter((t) => t.type === "debit").reduce((sum, t) => sum + t.amount, 0)
    const totalPending = Object.values(customerBalances).reduce((sum, balance) => sum + (balance > 0 ? balance : 0), 0)

    return { totalGiven, totalReceived, totalPending }
  }, [transactions, customerBalances])

  const selectedCustomer = useMemo(() => {
    return customers.find((c) => c.id === selectedCustomerId)
  }, [customers, selectedCustomerId])

  const selectedCustomerTransactions = useMemo(() => {
    return transactions.filter((t) => t.customerId === selectedCustomerId)
  }, [transactions, selectedCustomerId])

  const handleAddCustomer = async (customerData) => {
    if (hasFirebaseConfig && user && db) {
      try {
        await addDoc(collection(db, `artifacts/${appId}/users/${user.uid}/customers`), {
          ...customerData,
          createdAt: serverTimestamp(),
        })
        setIsCustomerFormOpen(false)
      } catch (error) {
        console.error("Error adding customer:", error)
      }
    } else {
      // Demo mode - add to local state
      const newCustomer = {
        id: Date.now().toString(),
        ...customerData,
        createdAt: new Date(),
      }
      setCustomers((prev) => [...prev, newCustomer])
      setIsCustomerFormOpen(false)
    }
  }

  const handleAddTransaction = async (transactionData) => {
    if (hasFirebaseConfig && user && selectedCustomerId && db) {
      try {
        await addDoc(collection(db, `artifacts/${appId}/users/${user.uid}/transactions`), {
          ...transactionData,
          customerId: selectedCustomerId,
          date: serverTimestamp(),
        })
        setIsTransactionFormOpen(false)
      } catch (error) {
        console.error("Error adding transaction:", error)
      }
    } else if (selectedCustomerId) {
      // Demo mode - add to local state
      const newTransaction = {
        id: Date.now().toString(),
        ...transactionData,
        customerId: selectedCustomerId,
        date: new Date(),
      }
      setTransactions((prev) => [newTransaction, ...prev])
      setIsTransactionFormOpen(false)
    }
  }

  const openCustomerDetail = (customerId) => {
    setSelectedCustomerId(customerId)
    setView("customerDetail")
  }

  if (loading) {
    return <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans p-4 md:p-6">
      <div className="max-w-4xl mx-auto">
        <Header isDemo={!hasFirebaseConfig || authError} authError={authError} />
        <main>
          {view === "dashboard" && (
            <Dashboard
              stats={dashboardStats}
              setView={setView}
              customerCount={customers.length}
              onAddCustomer={() => setIsCustomerFormOpen(true)}
            />
          )}
          {view === "customerList" && (
            <CustomerList
              customers={customers}
              balances={customerBalances}
              onSelectCustomer={openCustomerDetail}
              onAddCustomer={() => setIsCustomerFormOpen(true)}
              setView={setView}
            />
          )}
          {view === "customerDetail" && selectedCustomer && (
            <CustomerDetail
              customer={selectedCustomer}
              transactions={selectedCustomerTransactions}
              balance={customerBalances[selectedCustomerId] || 0}
              onAddTransaction={() => setIsTransactionFormOpen(true)}
              onBack={() => setView("customerList")}
            />
          )}
        </main>
        <CustomerForm
          isOpen={isCustomerFormOpen}
          onClose={() => setIsCustomerFormOpen(false)}
          onSave={handleAddCustomer}
        />
        {selectedCustomer && (
          <TransactionForm
            isOpen={isTransactionFormOpen}
            onClose={() => setIsTransactionFormOpen(false)}
            onSave={handleAddTransaction}
            customerName={selectedCustomer.name}
          />
        )}
      </div>
    </div>
  )
}

const Header = ({ isDemo, authError }) => (
  <header className="mb-6">
    <h1 className="text-3xl md:text-4xl font-bold text-indigo-400">Udhaar Manager</h1>
    <p className="text-slate-400">Your digital credit ledger</p>
    {isDemo && (
      <div className="mt-2 p-3 bg-yellow-900/50 border border-yellow-600 rounded-lg">
        <p className="text-yellow-300 text-sm">
          <strong>Demo Mode:</strong> Add Firebase environment variables to enable data persistence.
        </p>
      </div>
    )}
    {authError && (
      <div className="mt-2 p-3 bg-red-900/50 border border-red-600 rounded-lg">
        <p className="text-red-300 text-sm">
          <strong>Firebase Authentication Error:</strong> Please enable Authentication and Anonymous sign-in in your
          Firebase console.
        </p>
        <p className="text-red-400 text-xs mt-1">Running in demo mode until authentication is configured.</p>
      </div>
    )}
  </header>
)

const Dashboard = ({ stats, setView, customerCount, onAddCustomer }) => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <StatCard
        title="Total Udhaar Pending"
        value={stats.totalPending}
        icon={<RupeeIcon className="text-3xl" />}
        color="text-yellow-400"
      />
      <StatCard title="Total Udhaar Given" value={stats.totalGiven} icon={<ArrowUpIcon />} color="text-red-400" />
      <StatCard title="Total Repayments" value={stats.totalReceived} icon={<ArrowDownIcon />} color="text-green-400" />
    </div>
    <div className="flex flex-col sm:flex-row gap-4">
      <button
        onClick={() => setView("customerList")}
        className="flex-1 bg-indigo-600 hover:bg-indigo-700 transition-colors p-4 rounded-lg text-lg font-semibold flex items-center justify-center gap-2"
      >
        <UserGroupIcon /> View Customers ({customerCount})
      </button>
      <button
        onClick={onAddCustomer}
        className="flex-1 bg-green-600 hover:bg-green-700 transition-colors p-4 rounded-lg text-lg font-semibold flex items-center justify-center gap-2"
      >
        <PlusIcon /> Add New Customer
      </button>
    </div>
  </div>
)

const StatCard = ({ title, value, icon, color }) => (
  <div className="bg-slate-800 p-5 rounded-lg shadow-lg flex items-center gap-4">
    <div className={`${color} text-3xl`}>{icon}</div>
    <div>
      <p className="text-slate-400 text-sm">{title}</p>
      <p className={`${color} text-2xl font-bold flex items-center`}>
        <RupeeIcon className="mr-1" /> {value.toLocaleString("en-IN")}
      </p>
    </div>
  </div>
)

const CustomerList = ({ customers, balances, onSelectCustomer, onAddCustomer, setView }) => (
  <div>
    <div className="flex justify-between items-center mb-4">
      <button
        onClick={() => setView("dashboard")}
        className="flex items-center gap-2 text-indigo-400 hover:text-indigo-300"
      >
        <BackIcon /> Back to Dashboard
      </button>
      <h2 className="text-2xl font-semibold">Customers</h2>
    </div>
    <div className="space-y-3">
      {customers.length > 0 ? (
        customers.map((customer) => (
          <CustomerListItem
            key={customer.id}
            customer={customer}
            balance={balances[customer.id] || 0}
            onClick={() => onSelectCustomer(customer.id)}
          />
        ))
      ) : (
        <p className="text-slate-400 text-center py-8">No customers yet. Add one to get started!</p>
      )}
    </div>
    <button
      onClick={onAddCustomer}
      className="fixed bottom-6 right-6 bg-indigo-600 hover:bg-indigo-700 h-16 w-16 rounded-full flex items-center justify-center shadow-lg"
    >
      <PlusIcon />
    </button>
  </div>
)

const CustomerListItem = ({ customer, balance, onClick }) => {
  const balanceColor = balance > 0 ? "text-red-400" : "text-green-400"
  return (
    <div
      onClick={onClick}
      className="bg-slate-800 p-4 rounded-lg cursor-pointer hover:bg-slate-700 transition-colors flex justify-between items-center"
    >
      <div>
        <p className="font-semibold text-lg">{customer.name}</p>
        <p className="text-slate-400">{customer.phone}</p>
      </div>
      <div>
        <p className={`${balanceColor} text-lg font-bold flex items-center`}>
          <RupeeIcon className="mr-1" /> {Math.abs(balance).toLocaleString("en-IN")}
        </p>
        <p className="text-slate-500 text-xs text-right">{balance > 0 ? "Owed to you" : "You owe"}</p>
      </div>
    </div>
  )
}

const CustomerDetail = ({ customer, transactions, balance, onAddTransaction, onBack }) => (
  <div>
    <div className="mb-6">
      <button onClick={onBack} className="flex items-center gap-2 text-indigo-400 hover:text-indigo-300 mb-4">
        <BackIcon /> All Customers
      </button>
      <div className="bg-slate-800 p-4 rounded-lg">
        <h2 className="text-2xl font-bold">{customer.name}</h2>
        <p className="text-slate-400">{customer.phone}</p>
        <p className="text-slate-400 text-sm mt-1">{customer.details}</p>
        <div className="mt-4 border-t border-slate-700 pt-4">
          <p className="text-slate-400 text-sm">Outstanding Balance</p>
          <p className={`${balance > 0 ? "text-red-400" : "text-green-400"} text-3xl font-bold`}>
            <RupeeIcon className="mr-1" /> {Math.abs(balance).toLocaleString("en-IN")}
          </p>
        </div>
      </div>
    </div>

    <div className="flex gap-4 mb-6">
      <button
        onClick={() => onAddTransaction()}
        className="flex-1 bg-red-600 hover:bg-red-700 p-3 rounded-lg font-semibold"
      >
        Give Udhaar
      </button>
      <button
        onClick={() => onAddTransaction()}
        className="flex-1 bg-green-600 hover:bg-green-700 p-3 rounded-lg font-semibold"
      >
        Receive Payment
      </button>
    </div>

    <h3 className="text-xl font-semibold mb-3">Transaction History</h3>
    <div className="space-y-3">
      {transactions.length > 0 ? (
        transactions.map((t) => <TransactionItem key={t.id} transaction={t} />)
      ) : (
        <p className="text-slate-400 text-center py-8">No transactions for this customer yet.</p>
      )}
    </div>
  </div>
)

const TransactionItem = ({ transaction }) => {
  const isCredit = transaction.type === "credit"
  const date = transaction.date?.toDate
    ? transaction.date.toDate().toLocaleDateString("en-IN")
    : transaction.date instanceof Date
      ? transaction.date.toLocaleDateString("en-IN")
      : "Just now"
  return (
    <div className="bg-slate-800 p-4 rounded-lg flex items-center justify-between">
      <div>
        <p className={`${isCredit ? "text-red-400" : "text-green-400"} font-semibold`}>
          {isCredit ? "Udhaar Given" : "Payment Received"}
        </p>
        <p className="text-slate-400 text-sm">{transaction.reason}</p>
      </div>
      <div className="text-right">
        <p className={`${isCredit ? "text-red-400" : "text-green-400"} text-lg font-bold`}>
          {isCredit ? "-" : "+"} <RupeeIcon className="mr-1" />
          {transaction.amount.toLocaleString("en-IN")}
        </p>
        <p className="text-slate-500 text-xs">{date}</p>
      </div>
    </div>
  )
}

const CustomerForm = ({ isOpen, onClose, onSave }) => {
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [details, setDetails] = useState("")

  if (!isOpen) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    onSave({ name, phone, details })
    setName("")
    setPhone("")
    setDetails("")
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-lg p-6 w-full max-w-md">
        <h2 className="text-xl font-semibold mb-4">Add New Customer</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full p-3 bg-slate-700 rounded-md outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <input
            type="tel"
            placeholder="Phone Number (Optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full p-3 bg-slate-700 rounded-md outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <textarea
            placeholder="Details (e.g., Address, Company) (Optional)"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className="w-full p-3 bg-slate-700 rounded-md outline-none focus:ring-2 focus:ring-indigo-500 h-24 resize-none"
          />
          <div className="flex gap-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-slate-600 hover:bg-slate-700 p-3 rounded-md font-semibold"
            >
              Cancel
            </button>
            <button type="submit" className="flex-1 bg-indigo-600 hover:bg-indigo-700 p-3 rounded-md font-semibold">
              Save Customer
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const TransactionForm = ({ isOpen, onClose, onSave, customerName }) => {
  const [amount, setAmount] = useState("")
  const [reason, setReason] = useState("")
  const [type, setType] = useState("credit")

  if (!isOpen) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    const numericAmount = Number.parseFloat(amount)
    if (!numericAmount || numericAmount <= 0) return
    onSave({ amount: numericAmount, reason, type })
    setAmount("")
    setReason("")
    setType("credit")
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-lg p-6 w-full max-w-md">
        <h2 className="text-xl font-semibold mb-1">New Transaction</h2>
        <p className="text-slate-400 mb-4">For: {customerName}</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setType("credit")}
              className={`p-3 rounded-md font-semibold ${type === "credit" ? "bg-red-600" : "bg-slate-600 hover:bg-slate-700"}`}
            >
              Give Udhaar
            </button>
            <button
              type="button"
              onClick={() => setType("debit")}
              className={`p-3 rounded-md font-semibold ${type === "debit" ? "bg-green-600" : "bg-slate-600 hover:bg-slate-700"}`}
            >
              Receive Payment
            </button>
          </div>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xl">₹</span>
            <input
              type="number"
              placeholder="Amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="w-full p-3 pl-8 bg-slate-700 rounded-md outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <input
            type="text"
            placeholder="Reason (e.g., Groceries, Advance)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full p-3 bg-slate-700 rounded-md outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <div className="flex gap-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-slate-600 hover:bg-slate-700 p-3 rounded-md font-semibold"
            >
              Cancel
            </button>
            <button type="submit" className="flex-1 bg-indigo-600 hover:bg-indigo-700 p-3 rounded-md font-semibold">
              Add Transaction
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default App
