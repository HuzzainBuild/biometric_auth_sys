export type AccessResult = "granted" | "denied";


export type DenyReason = "no_match" | "low_score" | "sensor_error" | "timeout";


export interface AccessEvent {
  id: string; 
  ts: number; 
  deviceId: string;
  result: AccessResult;
  slot: number | null;
  score: number | null; 
  reason?: DenyReason;
  latencyMs?: number; 
  queued?: boolean; 
}

/** An enrolled person, stored at /users/{slot}. The slot is the R307 template number. */
export interface EnrolledUser {
  slot: number;
  name: string;
  role: string;
  enrolledAt: number; 
  active: boolean;
}

/** Latest state of the protected device, stored at /devices/{deviceId}. */
export interface DeviceStatus {
  deviceId: string;
  name: string;
  lastSeen: number; 
  relay: "off" | "on";
  wifiRssi?: number; 
  firmware?: string;
}

export type ConnectionState = "connecting" | "online" | "offline";
