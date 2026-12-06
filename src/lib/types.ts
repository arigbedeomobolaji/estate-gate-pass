export type Role = 'RESIDENT' | 'GUARD' | 'ADMIN';

export type GateSession = {
  gateId: string;
  gateName: string;
};
export type UserType = 'PERSONNEL' | 'CIVILIAN';
export type PermitStatus = 'APPROVED' | 'CANCELLED';
export type VisitStatus = 'EXPECTED' | 'INSIDE' | 'EXITED' | 'DENIED';
export type PermitCategory = 'STANDARD' | 'EXTENDED';
export type Gate = { id: string; name: string; active: boolean; description?: string };
export type User = {
  id: string;
  email: string | null;
  fullName: string;
  role: Role;
  userType: UserType;
  serviceNumber?: string;
  mustChangePassword: boolean;
  active: boolean;
  resident?: { id: string; houseNumber: string; phone: string };
  guard?: { id: string; assignedGateId?: string };
};
export type Permit = {
  id: string;
  permitNumber: string;
  qrToken: string;
  visitor: { id: string; fullName: string; phone: string };
  resident: { id: string; fullName: string; houseNumber: string };
  purpose: string;
  visitDate: string;
  visitEndDate?: string;
  startTime: string;
  endTime: string;
  vehicleRegistration?: string;
  vehicleType?: string;
  visitorPhotoUrl?: string;
  permitCategory?: PermitCategory;
  chargeAmount?: number;
  status: PermitStatus;
  visit?: { id: string; status: VisitStatus; entryAt?: string; exitAt?: string; entryGate?: string; exitGate?: string };
};
export type PermitRule = { id: string; name: string; maxFreeDays: number; chargePerDay: number; currency: string };

export type DependentStatus = 'PENDING' | 'ACTIVE' | 'EXPIRED' | 'REVOKED';
export type DependentRelationship = 'SPOUSE' | 'CHILD' | 'SIBLING' | 'PARENT' | 'DOMESTIC_STAFF' | 'OTHER';

export type Dependent = {
  id: string;
  passNumber: string;
  fullName: string;
  photoUrl?: string | null;
  relationship: DependentRelationship;
  phone: string;
  status: DependentStatus;
  startDate?: string | null;
  endDate?: string | null;
  approvedAt?: string | null;
  createdAt: string;
  resident: { id: string; houseNumber: string; user: { fullName: string } };
};

export type DependentEntry = {
  id: string;
  entryAt: string;
  exitAt?: string | null;
  gate?: { name: string } | null;
  guard?: { user: { fullName: string } } | null;
};
