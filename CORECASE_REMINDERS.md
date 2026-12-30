# CoreCase Book Sync Reminders

## Overview
Added visual warnings and notifications to remind users to send contracts and sync leads to CoreCase Book.

## Implementation

### 1. Stage Change Toast Notification
**File:** `src/pages/LeadDetail.jsx`

When a lead is moved to the "Sale Done" stage:
- A success toast appears after 1.5 seconds
- Message: "📋 Remember to send a contract and sync to CoreCase Book!"
- Icon: 💼 (briefcase)
- Duration: 6 seconds (longer than normal to ensure visibility)
- Only shows for Stanstead workspace

**Code Location:**
```javascript
// In the status mutation onSuccess handler
if (s === "sale_done" && getWorkspace() === "stanstead") {
  setTimeout(() => {
    toast.success(
      "📋 Remember to send a contract and sync to CoreCase Book!",
      { duration: 6000, icon: "💼" }
    );
  }, 1500);
}
```

### 2. Visual Warning Banners in ContractPanel
**File:** `src/components/ContractPanel.jsx`

Added two contextual warning banners:

#### A. No Contract Sent Warning (Amber)
- **When shown:** When lead is at "Sale Done" stage but no contracts exist
- **Color:** Amber/yellow warning theme
- **Icon:** AlertTriangle
- **Message:** "Action required - No contract has been sent yet. Send a contract to proceed with this sale."
- **Position:** Top of ContractPanel, above the header

#### B. Ready to Sync Warning (Blue)
- **When shown:** When contract is signed but not yet synced to CoreCase
- **Color:** Blue informational theme  
- **Icon:** ArrowRightCircle
- **Message:** "Ready to sync - Contract is signed! Click 'Move to CoreCase' below to sync this lead to CoreCase Book."
- **Position:** Top of ContractPanel, above the header

## User Flow

### Scenario 1: New Sale
1. User moves lead to "Sale Done" stage
2. ✅ Toast notification appears: "Remember to send a contract and sync to CoreCase Book!"
3. ✅ ContractPanel shows amber warning: "Action required - No contract has been sent yet"
4. User clicks "Send Contract" button
5. User sends contract to client
6. Amber warning disappears

### Scenario 2: Contract Signed
1. Client signs the contract
2. ✅ ContractPanel shows blue banner: "Ready to sync - Contract is signed!"
3. User clicks "Move to CoreCase" button
4. Lead syncs to CoreCase Book
5. Blue warning disappears
6. ✅ Green success badge appears: "Synced to CoreCase Book"

### Scenario 3: Already Synced
1. Lead is already synced to CoreCase
2. No warnings shown
3. ✅ Green success badge visible on contracts
4. ContractPanel shows: "This lead has been moved to CoreCase"

## Benefits

✅ **Proactive reminders** - Toast appears immediately when stage changes
✅ **Contextual warnings** - Banners show exactly what action is needed
✅ **Clear visual hierarchy** - Amber for required actions, blue for ready-to-sync, green for completed
✅ **Non-intrusive** - Warnings only appear when relevant
✅ **Action-oriented** - Messages tell users exactly what to do next

## Technical Details

- Uses react-hot-toast for notifications
- Warning banners use Tailwind CSS utility classes
- Icons from lucide-react library
- Conditional rendering based on contract state
- Workspace-specific logic (Stanstead only)

## Testing Checklist

- [x] Toast appears when moving lead to "Sale Done"
- [x] Amber warning shows when no contracts exist
- [x] Blue warning shows when contract signed but not synced
- [x] Warnings disappear after appropriate actions
- [x] No diagnostics or errors
- [x] Works only for Stanstead workspace
- [x] Proper timing on toast (1.5s delay, 6s duration)
