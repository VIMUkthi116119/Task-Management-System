import React from 'react';
import { Search, Filter, X, Users } from 'lucide-react';
import { UserWithStats } from '../types';

interface FilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  priority: string;
  onPriorityChange: (value: string) => void;
  assignedTo?: string;
  onAssignedToChange?: (value: string) => void;
  users?: UserWithStats[];
  onClearFilters: () => void;
  filteredCount: number;
  totalCount: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  search,
  onSearchChange,
  priority,
  onPriorityChange,
  assignedTo = 'all',
  onAssignedToChange,
  users = [],
  onClearFilters,
  filteredCount,
  totalCount,
}) => {
  const hasActiveFilters =
    search.trim() !== '' || priority !== 'all' || assignedTo !== 'all';

  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
      {/* Search Input */}
      <div className="relative flex-1">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search tasks by title or description..."
          className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
        />
        {search && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filter and Actions */}
      <div className="flex flex-wrap items-center gap-3">
        {onAssignedToChange && (
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-400 hidden sm:block" />
            <select
              value={assignedTo}
              onChange={(e) => onAssignedToChange(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-slate-700"
            >
              <option value="all">All Members</option>
              <option value="unassigned">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={String(u.id)}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 hidden sm:block" />
          <select
            value={priority}
            onChange={(e) => onPriorityChange(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-slate-700"
          >
            <option value="all">All Priorities</option>
            <option value="low">Low Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="high">High Priority</option>
          </select>
        </div>

        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 px-2 py-1.5 rounded hover:bg-slate-100 flex items-center gap-1 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Reset
          </button>
        )}

        <div className="text-xs text-slate-500 border-l border-slate-200 pl-3 hidden sm:block">
          Showing <span className="font-semibold text-slate-800">{filteredCount}</span> of {totalCount}
        </div>
      </div>
    </div>
  );
};
