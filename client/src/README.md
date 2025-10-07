# Transport & Agriculture Platform - Frontend Architecture

## 📁 Project Structure

This project follows a **feature-based architecture** with clear separation of concerns and role-based organization.

### 🏗️ Architecture Overview

```
src/
├── features/           # Feature-based modules
│   ├── auth/          # Authentication & Authorization
│   ├── transport/     # Fleet & vehicle management
│   ├── agriculture/   # Farm & crop management
│   ├── orders/        # Order management
│   ├── tracking/      # Real-time tracking
│   ├── profile/       # User profile & settings
│   ├── admin/         # Admin-only features
│   └── public/        # Public pages (landing, home)
├── shared/            # Shared resources
│   ├── components/    # Reusable UI components
│   ├── services/      # API services
│   ├── stores/        # Global state management
│   ├── types/         # TypeScript type definitions
│   ├── utils/         # Utility functions
│   └── lib/           # Third-party library configurations
└── app/               # App-level configuration
```

## 🎯 Feature Structure

Each feature follows a consistent internal structure:

```
features/[feature-name]/
├── components/        # Feature-specific components
├── pages/            # Feature pages/routes
├── hooks/            # Custom hooks for this feature
├── services/         # API services for this feature
├── stores/           # Feature-specific state (if needed)
├── types/            # Feature-specific types
├── utils/            # Feature-specific utilities
└── index.ts          # Feature exports
```

## 👥 Role-Based Organization

### 🔓 **Public Features**
- **Location**: `features/public/`
- **Access**: Everyone
- **Contains**: Landing page, home page, public content

### 👤 **User Features**
- **Location**: `features/auth/`, `features/transport/`, `features/agriculture/`, `features/orders/`, `features/profile/`
- **Access**: Authenticated users
- **Contains**: User-specific functionality

### 🛡️ **Admin Features**
- **Location**: `features/admin/`
- **Access**: Admin users only
- **Contains**: Admin dashboard, user management, system settings

## 🧩 Component Organization

### Shared Components (`shared/components/`)
- **UI Components**: Reusable design system components
- **Layout Components**: App-wide layout components
- **Common Components**: Components used across multiple features

### Feature Components (`features/[name]/components/`)
- Components specific to that feature
- Not intended for reuse outside the feature

## 📦 Import Strategy

### ✅ Recommended Imports

```typescript
// Feature imports (use index files)
import { Login, useAuthStore } from '@/features/auth';
import { VehicleCard, transportService } from '@/features/transport';
import { FarmCard, agricultureService } from '@/features/agriculture';

// Shared imports
import { Button, Layout } from '@/shared/components';
import { apiService } from '@/shared/services';
```

### ❌ Avoid Direct Imports

```typescript
// Don't import directly from internal feature files
import { Login } from '@/features/auth/pages/Login'; // ❌
import { VehicleCard } from '@/features/transport/components/VehicleCard'; // ❌
```

## 🔄 State Management

### Global State (`shared/stores/`)
- App-wide state (theme, global settings)
- Cross-feature state

### Feature State (`features/[name]/stores/`)
- Feature-specific state
- State that doesn't need to be shared

## 🛠️ Development Guidelines

### Adding New Features

1. Create feature directory: `features/new-feature/`
2. Add required subdirectories: `components/`, `pages/`, `services/`, etc.
3. Create `index.ts` with proper exports
4. Update routing in `App.tsx`

### Adding New Components

1. **Shared Component**: Add to `shared/components/ui/` or `shared/components/layout/`
2. **Feature Component**: Add to `features/[name]/components/`
3. Export from appropriate `index.ts`

### Adding New Services

1. **Shared Service**: Add to `shared/services/`
2. **Feature Service**: Add to `features/[name]/services/`
3. Export from feature's `index.ts`

## 🎨 Styling Strategy

- **Global Styles**: `src/index.css`
- **Component Styles**: Tailwind CSS classes
- **Theme**: Configured in `shared/lib/`

## 🧪 Testing Strategy

- **Unit Tests**: Co-located with components
- **Integration Tests**: In `__tests__/` directories
- **E2E Tests**: Separate `e2e/` directory

## 📱 Responsive Design

- **Mobile First**: Design for mobile, enhance for desktop
- **Breakpoints**: Follow Tailwind CSS breakpoints
- **Components**: All components should be responsive

## 🔐 Security Considerations

- **Route Protection**: Implemented in `App.tsx`
- **Role-Based Access**: Admin features separated
- **API Security**: Handled in `shared/services/api.ts`

## 📈 Performance

- **Code Splitting**: Features are naturally split
- **Lazy Loading**: Implement for large features
- **Bundle Analysis**: Use Vite bundle analyzer

## 🚀 Getting Started

1. **Install Dependencies**: `npm install`
2. **Start Development**: `npm run dev`
3. **Build for Production**: `npm run build`

## 📚 Additional Resources

- [React Best Practices](https://react.dev/learn)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Vite Documentation](https://vitejs.dev/guide/)