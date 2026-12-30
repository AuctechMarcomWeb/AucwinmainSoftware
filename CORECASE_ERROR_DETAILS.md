# CoreCase Book Sync - Detailed Error Reporting

## Overview
Enhanced the CoreCase Book sync failure handling to provide comprehensive error details in a dedicated modal dialog.

## Implementation

### Error Capture & Display
**File:** `src/pages/LeadDetail.jsx`

When a CoreCase sync fails, the system now:
1. Captures detailed error information
2. Shows a clickable error toast
3. Opens a detailed error modal
4. Provides actionable solutions and retry functionality

## Error Modal Contents

### 1. Error Summary (Red Banner)
- Icon: ❌ XCircle
- Message: "Failed to sync lead to CoreCase Book"
- Description: Clear explanation of what went wrong

### 2. Error Details Section
Displays comprehensive technical information:

**Fields Shown:**
- **Message:** Human-readable error message
- **Status:** HTTP status code (e.g., 404, 500, 503)
- **Status Text:** HTTP status text (e.g., "Not Found", "Internal Server Error")
- **Time:** Exact timestamp when error occurred

### 3. Backend Response (If Available)
Shows the raw JSON response from the backend in a code block:
```json
{
  "error": "Missing required field: email",
  "field": "email",
  "code": "VALIDATION_ERROR"
}
```

**Styling:**
- Dark background (slate-900)
- Green monospace text (terminal-style)
- Properly formatted JSON with 2-space indent
- Scrollable if response is large

### 4. Common Issues & Solutions (Blue Info Box)
Helpful troubleshooting guide:
- Missing required fields (email, phone, address)
- CoreCase Book API down or unreachable
- Authentication credentials expired
- Network connectivity issues
- Lead data format incompatibility

### 5. Action Buttons

**Copy Error Details**
- Copies full error JSON to clipboard
- Shows "Error details copied" success toast
- Useful for sharing with support team

**Close**
- Dismisses the modal
- Returns to lead detail page

**Retry Sync**
- Automatically retries the sync
- Re-triggers the stage change mutation
- Shows loading → success/failure again

## Error Data Structure

```javascript
{
  message: string,           // Error message
  status: number | string,   // HTTP status code or "N/A"
  statusText: string,        // HTTP status text
  data: object | null,       // Backend response data
  timestamp: string          // ISO timestamp
}
```

## User Experience Flow

### When Sync Fails:

1. **Toast Notification** (8 seconds, red)
   - Message: "❌ CoreCase sync failed. Click to view details."
   - Clickable: Opens error modal
   - Longer duration to ensure visibility

2. **User Clicks Toast** (or it auto-dismisses)
   - Modal opens immediately
   - Shows all error details

3. **User Reviews Error**
   - Reads error message
   - Checks status code
   - Reviews backend response
   - Considers common issues

4. **User Takes Action**
   - **Option A:** Copy error details → Share with support
   - **Option B:** Click "Retry Sync" → Attempts sync again
   - **Option C:** Click "Close" → Fix issue manually, try later

## Example Error Scenarios

### Scenario 1: Missing Required Field
```json
{
  "message": "Missing required field: email",
  "status": 400,
  "statusText": "Bad Request",
  "data": {
    "error": "Validation failed",
    "field": "email",
    "required": true
  },
  "timestamp": "2024-01-15T10:30:45.123Z"
}
```

### Scenario 2: CoreCase API Down
```json
{
  "message": "Failed to connect to CoreCase Book API",
  "status": 503,
  "statusText": "Service Unavailable",
  "data": {
    "error": "ECONNREFUSED",
    "service": "corecase-book",
    "endpoint": "https://api.corecasebook.com"
  },
  "timestamp": "2024-01-15T10:30:45.123Z"
}
```

### Scenario 3: Authentication Error
```json
{
  "message": "CoreCase Book authentication failed",
  "status": 401,
  "statusText": "Unauthorized",
  "data": {
    "error": "Invalid or expired API credentials",
    "code": "AUTH_FAILED"
  },
  "timestamp": "2024-01-15T10:30:45.123Z"
}
```

### Scenario 4: Network Timeout
```json
{
  "message": "Request timeout",
  "status": 504,
  "statusText": "Gateway Timeout",
  "data": null,
  "timestamp": "2024-01-15T10:30:45.123Z"
}
```

## Benefits

✅ **Transparent error reporting** - Shows exactly what went wrong
✅ **Technical details** - Includes status codes, timestamps, backend responses
✅ **User-friendly** - Explains common issues in plain language
✅ **Actionable** - Provides retry and copy buttons
✅ **Developer-friendly** - JSON response visible for debugging
✅ **Support-ready** - Easy to copy and share error details

## Modal Features

### Visual Design
- **Red banner** for error summary (clear alert)
- **Blue info box** for troubleshooting tips (helpful guidance)
- **Dark code block** for JSON (developer-friendly)
- **Clean layout** with proper spacing and typography

### Functionality
- **Click toast to open** - Quick access to details
- **Copy to clipboard** - One-click error sharing
- **Retry sync** - Don't have to navigate away
- **Responsive** - Works on mobile and desktop

## Technical Notes

### Error Extraction
Handles multiple error formats:
```javascript
{
  message: error?.message || "Unknown error",
  status: error?.status || error?.response?.status || "N/A",
  statusText: error?.statusText || error?.response?.statusText || "",
  data: error?.response?.data || error?.data || null
}
```

### State Management
- Uses React `useState` to store error object
- Modal visibility controlled by truthy error state
- Clears error when modal closes

### Integration
- Works with existing toast notification system
- Uses existing Modal component
- Consistent with app's design system

## Testing Checklist

- [x] Error modal opens when sync fails
- [x] All error details display correctly
- [x] JSON response formatted and readable
- [x] Copy to clipboard works
- [x] Retry button re-attempts sync
- [x] Close button dismisses modal
- [x] Toast is clickable
- [x] Modal responsive on mobile
- [x] No diagnostics or errors
- [x] Proper error state management
