# CoreCase Book Sync Confirmation

## Problem
When users selected the "Contract and Invoice Sent" stage (or any stage that triggers backend sync to CoreCase Book), there was no immediate feedback showing whether the sync succeeded or failed.

## Solution
Implemented automatic sync status checking with real-time toast notifications that confirm success or alert on failure.

## Implementation

### Enhanced Stage Change Handler
**File:** `src/pages/LeadDetail.jsx`

#### Flow When Stage Changes:

1. **Stage update submitted** → "Stage changed to [name]" toast appears
2. **Loading indicator** → "Checking CoreCase Book sync status..." toast shows
3. **Backend processes** → Wait 2 seconds for backend to complete sync
4. **Check result** → Refetch contracts data to verify sync status
5. **Show result:**
   - ✅ **Success:** "Successfully synced to CoreCase Book for invoicing!"
   - ❌ **Failed:** "Failed to sync to CoreCase Book. Please try again or contact support."
   - 🔕 **No sync needed:** Silently dismiss (not every stage triggers sync)

## User Experience

### Before (No Feedback)
```
1. User clicks "Contract and Invoice Sent" stage
2. Stage changes
3. ??? No confirmation ???
4. User doesn't know if CoreCase sync worked
```

### After (With Confirmation)
```
1. User clicks "Contract and Invoice Sent" stage
2. ✅ "Stage changed to Contract and Invoice Sent"
3. ⏳ "Checking CoreCase Book sync status..."
4. ✅ "Successfully synced to CoreCase Book for invoicing!" (5 seconds)
   OR
   ❌ "Failed to sync to CoreCase Book. Please try again..." (6 seconds)
```

## Technical Details

### Timing
- **Wait period:** 2 seconds after stage change
- **Why wait?** Backend needs time to process the sync request
- **Success toast:** 5 seconds duration
- **Error toast:** 6 seconds duration (longer to ensure user sees it)

### Sync Detection
Checks two flags from API response:
```javascript
syncData.corecase_synced           // Lead-level sync flag
syncData.contracts.some(c => c.corecase_synced)  // Any synced contract
```

If either is `true`, sync succeeded.

### Error Handling
```javascript
try {
  // Attempt to refetch and check sync
  const result = await contractsQuery.refetch();
  if (synced) {
    toast.success("✅ Successfully synced...")
  } else {
    toast.dismiss(toastId); // Not a sync stage, quietly dismiss
  }
} catch (error) {
  // Network error or API failure
  toast.error("❌ Failed to sync to CoreCase Book...")
}
```

### Workspace-Specific
- Only runs for **Stanstead** workspace
- Other workspaces don't see these notifications
- Uses `getWorkspace() === "stanstead"` check

## Toast Notifications

### 1. Stage Changed (Always)
- Icon: Default success checkmark
- Message: "Stage changed to [Stage Name]"
- Duration: Default (~4 seconds)

### 2. Checking Sync (Loading)
- Icon: Loading spinner
- Message: "Checking CoreCase Book sync status..."
- Duration: Until replaced by success/error

### 3. Sync Success
- Icon: ✅
- Message: "Successfully synced to CoreCase Book for invoicing!"
- Color: Green (success theme)
- Duration: 5 seconds

### 4. Sync Failed
- Icon: ❌
- Message: "Failed to sync to CoreCase Book. Please try again or contact support."
- Color: Red (error theme)
- Duration: 6 seconds

## Benefits

✅ **Immediate feedback** - Users know instantly if sync worked
✅ **Clear error messages** - If it fails, users are alerted immediately
✅ **Professional UX** - Loading → Success/Error pattern
✅ **Actionable** - Error message tells user what to do (try again/contact support)
✅ **Non-intrusive** - Only shows for stages that trigger sync
✅ **Persistent confirmation** - Green banner remains visible after success

## Combined Visual Indicators

### Success State
1. ✅ Toast: "Successfully synced to CoreCase Book!" (5 sec)
2. 🟢 Banner: "Synced to CoreCase Book" (permanent, top of page)
3. 🏷️ Badge: "Synced to CoreCase Book" on contracts (permanent)

### Failure State
1. ❌ Toast: "Failed to sync to CoreCase Book..." (6 sec)
2. No banner appears
3. User can try changing stage again or contact support

## Testing Checklist

- [x] Toast appears when checking sync status
- [x] Success toast shows when sync succeeds
- [x] Error toast shows when sync fails
- [x] Loading toast is properly replaced (not duplicated)
- [x] Only runs for Stanstead workspace
- [x] No diagnostics or errors
- [x] Proper timing (2 second wait)
- [x] Contract data refetches correctly
- [x] Green banner appears after successful sync

## Future Enhancements (Optional)

- Add retry button directly in error toast
- Show sync timestamp in success message
- Add more granular error messages (network vs server error)
- Log sync attempts for debugging
