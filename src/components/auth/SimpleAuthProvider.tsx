// This file has been removed as part of authentication system consolidation.
// The SimpleAuthProvider contained hardcoded test accounts and conflicted with the main UserProvider.
// All authentication is now handled through the UserProvider in src/stores/user-store.tsx

import { useUser } from "@/stores/user-store";

export default useUser;
export { useUser as useAuth };
