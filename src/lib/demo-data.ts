import type { Employee } from "@/types/performance";

// Fallback roster used only on the demo login selector if Supabase has not been seeded yet.
// All actual review reads/writes require Supabase to be configured and initialized.
export const FALLBACK_EMPLOYEES: Employee[] = [
  { id: "10000000-0000-4000-8000-000000000001", name: "Aarav Sharma", role: "Warehouse Supervisor", department: "Operations", avatar_initials: "AS" },
  { id: "10000000-0000-4000-8000-000000000002", name: "Priya Nair", role: "Logistics Coordinator", department: "Logistics", avatar_initials: "PN" },
  { id: "10000000-0000-4000-8000-000000000003", name: "Rohan Mehta", role: "Refrigeration Engineer", department: "Engineering", avatar_initials: "RM" },
  { id: "10000000-0000-4000-8000-000000000004", name: "Sneha Reddy", role: "Accounts Executive", department: "Finance", avatar_initials: "SR" },
  { id: "10000000-0000-4000-8000-000000000005", name: "Karan Malhotra", role: "Sales Executive", department: "Sales", avatar_initials: "KM" },
  { id: "10000000-0000-4000-8000-000000000006", name: "Divya Banerjee", role: "HR Executive", department: "HR & Admin", avatar_initials: "DB" },
  { id: "10000000-0000-4000-8000-000000000007", name: "Arjun Patel", role: "Cold Room Technician", department: "Engineering", avatar_initials: "AP" },
  { id: "10000000-0000-4000-8000-000000000008", name: "Vikram Singh", role: "Fleet Manager", department: "Logistics", avatar_initials: "VS" },
  { id: "10000000-0000-4000-8000-000000000009", name: "Meera Joshi", role: "Inventory Controller", department: "Operations", avatar_initials: "MJ" },
  { id: "10000000-0000-4000-8000-000000000010", name: "Aditya Verma", role: "Quality Assurance Lead", department: "Quality & Compliance", avatar_initials: "AV" },
  { id: "10000000-0000-4000-8000-000000000011", name: "Neha Kulkarni", role: "Dispatch Planner", department: "Logistics", avatar_initials: "NK" },
  { id: "10000000-0000-4000-8000-000000000012", name: "Siddharth Rao", role: "Maintenance Technician", department: "Engineering", avatar_initials: "SR" },
  { id: "10000000-0000-4000-8000-000000000013", name: "Ananya Iyer", role: "Procurement Specialist", department: "Operations", avatar_initials: "AI" },
  { id: "10000000-0000-4000-8000-000000000014", name: "Rahul Deshmukh", role: "Key Account Manager", department: "Sales", avatar_initials: "RD" },
  { id: "10000000-0000-4000-8000-000000000015", name: "Pooja Agarwal", role: "Compliance Officer", department: "Quality & Compliance", avatar_initials: "PA" },
  { id: "10000000-0000-4000-8000-000000000016", name: "Kabir Kapoor", role: "Shift Lead", department: "Operations", avatar_initials: "KK" },
  { id: "10000000-0000-4000-8000-000000000017", name: "Ishita Chatterjee", role: "Payroll Specialist", department: "Finance", avatar_initials: "IC" },
  { id: "10000000-0000-4000-8000-000000000018", name: "Varun Menon", role: "IoT Telemetry Analyst", department: "Engineering", avatar_initials: "VM" },
  { id: "10000000-0000-4000-8000-000000000019", name: "Tanya Bhatia", role: "Customer Success Lead", department: "Sales", avatar_initials: "TB" },
  { id: "10000000-0000-4000-8000-000000000020", name: "Nikhil Saxena", role: "Safety & Audit Coordinator", department: "HR & Admin", avatar_initials: "NS" },
];
