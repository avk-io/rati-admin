"use client";

import * as React from "react";
import { KeyRound, Loader2, Plus } from "lucide-react";
import { get, patch, post } from "@/api/client";
import type {
  AdminRole,
  AdminStatus,
  CreateAdminResponse,
  PublicAdmin,
  ResetPasswordResponse,
} from "@/api/types";
import { SecretModal, type SecretItem } from "@/components/secret-modal";
import { Alert } from "@/components/ui/alert";
import { AlertDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context/auth-context";
import { formatDateTime } from "@/lib/utils";

export default function AdminUsersPage() {
  const { admin: currentAdmin } = useAuth();
  const isAdmin = currentAdmin?.role === "admin";

  const [users, setUsers] = React.useState<PublicAdmin[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Create modal
  const [showCreate, setShowCreate] = React.useState(false);
  const [newEmail, setNewEmail] = React.useState("");
  const [newRole, setNewRole] = React.useState<AdminRole>("admin");
  const [creating, setCreating] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | null>(null);

  // One-time temporary password modal
  const [secretModal, setSecretModal] = React.useState<{
    title: string;
    description: string;
    secrets: SecretItem[];
  } | null>(null);

  // Reset password / disable confirm dialog
  const [confirmReset, setConfirmReset] = React.useState<PublicAdmin | null>(
    null,
  );
  const [busyUserId, setBusyUserId] = React.useState<string | null>(null);

  const applyUsersResponse = React.useCallback(
    (res: Awaited<ReturnType<typeof get<PublicAdmin[]>>>) => {
      if (res.error || !res.data) {
        setError(res.error?.message || "Failed to load admin users");
      } else {
        setUsers(Array.isArray(res.data) ? res.data : []);
      }
      setIsLoading(false);
    },
    [],
  );

  const loadUsers = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const res = await get<PublicAdmin[]>("/admins");
    applyUsersResponse(res);
  }, [applyUsersResponse]);

  React.useEffect(() => {
    let cancelled = false;
    get<PublicAdmin[]>("/admins").then((res) => {
      if (!cancelled) {
        applyUsersResponse(res);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [applyUsersResponse]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      const res = await post<CreateAdminResponse>("/admins", {
        email: newEmail.trim(),
        role: newRole,
      });
      if (res.error || !res.data) {
        setCreateError(res.error?.message || "Failed to create admin user");
        return;
      }

      setShowCreate(false);
      setNewEmail("");
      setNewRole("admin");
      setSecretModal({
        title: `Temporary Password for ${res.data.admin.email}`,
        description:
          "The new admin must change this password on first sign-in.",
        secrets: [
          { label: "Email", value: res.data.admin.email },
          { label: "Temporary Password", value: res.data.temporaryPassword },
        ],
      });
      await loadUsers();
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateUser = async (
    target: PublicAdmin,
    body: { status?: AdminStatus; role?: AdminRole },
  ) => {
    setBusyUserId(target.id);
    setError(null);
    const res = await patch<PublicAdmin>(`/admins/${target.id}`, body);
    setBusyUserId(null);
    if (res.error || !res.data) {
      setError(res.error?.message || "Failed to update admin user");
      return;
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === target.id ? res.data! : u)),
    );
  };

  const handleConfirmReset = async () => {
    if (!confirmReset) return;
    setBusyUserId(confirmReset.id);
    setError(null);
    const res = await post<ResetPasswordResponse>(
      `/admins/${confirmReset.id}/reset-password`,
      {},
    );
    setBusyUserId(null);
    setConfirmReset(null);

    if (res.error || !res.data) {
      setError(res.error?.message || "Failed to reset password");
      return;
    }

    setSecretModal({
      title: `Password Reset for ${res.data.admin.email}`,
      description:
        "All active sessions for this user were revoked. Share this temporary password securely.",
      secrets: [
        { label: "Email", value: res.data.admin.email },
        { label: "Temporary Password", value: res.data.temporaryPassword },
      ],
    });
    await loadUsers();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-sage-950">Admin Users</h1>
          <p className="text-sm text-sage-500">
            Manage platform super-admins and finance operators
          </p>
        </div>

        {isAdmin && (
          <Button
            onClick={() => {
              setCreateError(null);
              setShowCreate(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Create Admin
          </Button>
        )}
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {isLoading ? (
        <div className="flex items-center justify-center py-12 text-sage-600 text-sm">
          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
          Loading admin users...
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Password State</TableHead>
              <TableHead>Last Login</TableHead>
              {isAdmin && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={isAdmin ? 6 : 5}
                  className="text-center text-sage-500 py-8"
                >
                  No admin users found.
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => {
                const isSelf = currentAdmin?.id === user.id;
                const isBusy = busyUserId === user.id;

                return (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium text-sage-950">
                      {user.email}
                      {isSelf && (
                        <span className="ml-2 text-xs text-sage-500">
                          (You)
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {isAdmin && !isSelf ? (
                        <select
                          value={user.role}
                          disabled={isBusy}
                          onChange={(e) =>
                            void handleUpdateUser(user, {
                              role: e.target.value as AdminRole,
                            })
                          }
                          className="px-2 py-1 text-xs border border-sage-300 rounded bg-white text-sage-900"
                        >
                          <option value="admin">admin</option>
                          <option value="finance">finance</option>
                        </select>
                      ) : (
                        <span className="rounded bg-sage-100 px-2 py-0.5 text-xs font-medium uppercase text-sage-800">
                          {user.role}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span
                        className={
                          user.status === "active"
                            ? "inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                            : "inline-flex rounded-full bg-clay-100 px-2.5 py-0.5 text-xs font-medium text-clay-700"
                        }
                      >
                        {user.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-sage-600">
                      {user.mustChangePassword ? (
                        <span className="text-amber-700 font-medium">
                          Must change password
                        </span>
                      ) : (
                        "Active"
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-sage-500">
                      {formatDateTime(user.lastLoginAt)}
                    </TableCell>
                    {isAdmin && (
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => setConfirmReset(user)}
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            Reset PW
                          </Button>
                          {!isSelf && (
                            <Button
                              size="sm"
                              variant={
                                user.status === "active"
                                  ? "destructive"
                                  : "secondary"
                              }
                              disabled={isBusy}
                              onClick={() =>
                                void handleUpdateUser(user, {
                                  status:
                                    user.status === "active"
                                      ? "disabled"
                                      : "active",
                                })
                              }
                            >
                              {user.status === "active" ? "Disable" : "Enable"}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      )}

      {/* Create Admin Modal */}
      {showCreate && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        >
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl border border-sage-200">
            <h3 className="text-lg font-bold text-sage-950">Create Admin User</h3>
            <p className="text-xs text-sage-500 mt-1">
              A temporary password will be generated and shown once.
            </p>

            {createError && (
              <Alert variant="error" className="mt-4">
                {createError}
              </Alert>
            )}

            <form
              onSubmit={(e) => void handleCreate(e)}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-sage-700 mb-1">
                  Email
                </label>
                <Input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="operator@company.com"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-sage-700 mb-1">
                  Role
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as AdminRole)}
                  className="w-full px-3 py-2 text-sm border border-sage-300 rounded-md bg-white text-sage-950"
                >
                  <option value="admin">admin (Full access)</option>
                  <option value="finance">finance (Read &amp; wallet adjustments)</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={creating}
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={creating}>
                  {creating ? "Creating..." : "Create User"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AlertDialog
        open={confirmReset !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmReset(null);
        }}
        title="Reset Admin Password?"
        description={
          confirmReset
            ? `This will revoke all active sessions for ${confirmReset.email} and generate a new temporary password.`
            : undefined
        }
        confirmText="Reset Password"
        destructive={true}
        loading={busyUserId !== null}
        onConfirm={handleConfirmReset}
      />

      {secretModal && (
        <SecretModal
          open={true}
          onClose={() => setSecretModal(null)}
          title={secretModal.title}
          description={secretModal.description}
          secrets={secretModal.secrets}
        />
      )}
    </div>
  );
}
