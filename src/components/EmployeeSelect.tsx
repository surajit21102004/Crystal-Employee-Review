"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, Users, X } from "lucide-react";
import type { Employee } from "@/types/performance";

interface EmployeeSelectProps {
  employees: Employee[];
  value: string;
  onChange: (employeeId: string) => void;
  placeholder?: string;
  id?: string;
  label?: string;
}

export function EmployeeSelect({
  employees,
  value,
  onChange,
  placeholder = "Select your name",
  id,
  label = "Select employee",
}: EmployeeSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === value) ?? null,
    [employees, value]
  );

  const departments = useMemo(() => {
    const set = new Set(employees.map((e) => e.department));
    return ["All", ...Array.from(set).sort()];
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      if (departmentFilter !== "All" && emp.department !== departmentFilter) {
        return false;
      }
      if (!q) return true;
      return (
        emp.name.toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q)
      );
    });
  }, [employees, search, departmentFilter]);

  useEffect(() => {
    if (!open) return;

    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 40);

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleSelect(empId: string) {
    onChange(empId);
    setOpen(false);
    setSearch("");
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        id={id}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={label}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm shadow-xs transition hover:border-[#0B1F48]/45 focus:border-[#0B1F48] focus:outline-none focus:ring-2 focus:ring-[#0B1F48]/15"
      >
        {selectedEmployee ? (
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B1F48] text-[10px] font-extrabold text-white">
              {selectedEmployee.avatar_initials}
            </span>
            <span className="min-w-0 truncate font-semibold text-[#0B1F48]">
              {selectedEmployee.name}
            </span>
            <span className="hidden shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 sm:inline-block">
              {selectedEmployee.department}
            </span>
          </span>
        ) : (
          <span className="flex items-center gap-2 font-medium text-slate-400">
            <Users className="h-4 w-4 text-slate-400" />
            <span>{placeholder}</span>
          </span>
        )}

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? "rotate-180 text-[#0B1F48]" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Employees list"
          className="absolute left-0 z-50 mt-2 w-full min-w-[280px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          {/* Search Bar */}
          <div className="border-b border-slate-100 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee by name or role..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-8 pl-8.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F48] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1F48]/15"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Department Filter Chips */}
            <div className="crystal-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1">
              {departments.map((dept) => {
                const active = departmentFilter === dept;
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setDepartmentFilter(dept)}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      active
                        ? "bg-[#0B1F48] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-[#0B1F48]"
                    }`}
                  >
                    {dept}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Employee Options */}
          <div className="crystal-scrollbar max-h-60 overflow-y-auto p-1.5">
            {filteredEmployees.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs font-medium text-slate-500">
                No employees found for &ldquo;{search || departmentFilter}&rdquo;.
              </div>
            ) : (
              filteredEmployees.map((emp) => {
                const isSelected = emp.id === value;
                return (
                  <button
                    key={emp.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(emp.id)}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                      isSelected
                        ? "bg-[#0B1F48] text-white"
                        : "text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                          isSelected
                            ? "bg-[#F5B81C] text-[#0B1F48]"
                            : "bg-[#0B1F48]/10 text-[#0B1F48]"
                        }`}
                      >
                        {emp.avatar_initials}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`truncate text-xs font-bold ${
                            isSelected ? "text-white" : "text-[#0B1F48]"
                          }`}
                        >
                          {emp.name}
                        </p>
                        <p
                          className={`truncate text-[11px] ${
                            isSelected ? "text-slate-200" : "text-slate-500"
                          }`}
                        >
                          {emp.role} · {emp.department}
                        </p>
                      </div>
                    </div>

                    {isSelected && (
                      <Check className="h-4 w-4 shrink-0 text-[#F5B81C]" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
