# Realtime Video Chat Application

A modern, full-stack video chat application built with Angular, Node.js, and WebRTC technology. Features real-time video calling, text chat, and user management with a professional UI similar to Microsoft Teams or Slack.

## 🚀 Features

### Video Calling
- **Real-time video calls** using WebRTC technology
- **50-50 split layout** for equal screen space
- **Audio/Video controls** - Mute, unmute, camera on/off
- **Screen sharing** capability
- **Call duration timer** and status indicators
- **Responsive design** - Works on desktop and mobile

### Chat System
- **Real-time messaging** during video calls
- **Message history** with timestamps
- **User identification** - Shows who sent each message
- **Unread message counter** with notification badges
- **Modern chat UI** with message bubbles

### User Management
- **User authentication** with JWT tokens
- **User registration and login**
- **Online/offline status** tracking
- **User search** functionality
- **Profile management**

### Modern UI/UX
- **Angular Material** design system
- **Professional interface** similar to enterprise apps
- **Dark theme** for video calls
- **Smooth animations** and transitions
- **Responsive layout** for all screen sizes

## 🛠️ Tech Stack

### Frontend
- **Angular 17** - Modern web framework
- **Angular Material** - UI component library
- **TypeScript** - Type-safe JavaScript
- **WebRTC** - Real-time video/audio communication
- **Socket.io Client** - Real-time messaging
- **RxJS** - Reactive programming

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **TypeScript** - Type-safe JavaScript
- **Socket.io** - Real-time communication
- **TypeORM** - Database ORM
- **MySQL** - Database
- **JWT** - Authentication
- **bcryptjs** - Password hashing

### Database
- **MySQL** - Relational database
- **TypeORM** - Object-relational mapping

## 📁 Project Structure

```
realtime-video-chat/
├── frontend/                 # Angular application
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/   # Angular components
│   │   │   ├── services/     # Angular services
│   │   │   ├── models/       # TypeScript interfaces
│   │   │   ├── guards/       # Route guards
│   │   │   └── interceptors/ # HTTP interceptors
│   │   ├── assets/           # Static assets
│   │   └── environments/     # Environment configs
│   ├── package.json
│   └── angular.json
├── backend/                  # Node.js application
│   ├── src/
│   │   ├── entities/         # Database entities
│   │   ├── routes/           # API routes
│   │   ├── services/         # Business logic
│   │   ├── middleware/       # Express middleware
│   │   └── config/           # Configuration
│   ├── package.json
│   └── tsconfig.json
├── .gitignore
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- MySQL database

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/realtime-video-chat.git
   cd realtime-video-chat
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

4. **Set up environment variables**
   
   Create `backend/.env` file:
   ```env
   PORT=3000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USERNAME=your_mysql_username
   DB_PASSWORD=your_mysql_password
   DB_DATABASE=video_chat
   JWT_SECRET=your-super-secret-jwt-key
   JWT_EXPIRES_IN=7d
   CORS_ORIGIN=http://localhost:4200
   NODE_ENV=development
   ```

5. **Set up the database**
   - Create a MySQL database named `video_chat`
   - The application will automatically create tables on first run

6. **Start the backend server**
   ```bash
   cd backend
   npm run dev
   ```

7. **Start the frontend development server**
   ```bash
   cd frontend
   npm start
   ```

8. **Open the application**
   - Navigate to `http://localhost:4200`
   - Register a new account or login
   - Start video calling!

## 📱 Usage

### Getting Started
1. **Register/Login** - Create an account or login with existing credentials
2. **View Online Users** - See all available users in the sidebar
3. **Start a Call** - Click the video call button next to any online user
4. **Video Call** - Enjoy real-time video calling with 50-50 split layout
5. **Chat** - Use the chat panel during calls for text messaging

### Features
- **Video Controls** - Toggle camera, microphone, and screen sharing
- **Chat** - Send real-time messages during calls
- **User Status** - See who's online, away, or busy
- **Call Duration** - Track how long you've been on the call
- **Responsive Design** - Works on desktop, tablet, and mobile

## 🔧 Development

### Backend Development
```bash
cd backend
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
```

### Frontend Development
```bash
cd frontend
npm start            # Start development server
npm run build        # Build for production
npm run test         # Run unit tests
npm run e2e          # Run end-to-end tests
```

## 🗄️ Database Schema

### Users Table
- `id` - Primary key (UUID)
- `username` - Unique username
- `email` - Unique email address
- `password` - Hashed password
- `firstName` - User's first name
- `lastName` - User's last name
- `avatar` - Profile picture URL
- `status` - Online/offline/away/busy
- `lastSeen` - Last activity timestamp
- `createdAt` - Account creation date
- `updatedAt` - Last update date

### Messages Table
- `id` - Primary key (UUID)
- `senderId` - Foreign key to users table
- `receiverId` - Foreign key to users table
- `roomId` - Call room identifier
- `content` - Message content
- `type` - Message type (text/image/file)
- `isRead` - Read status
- `createdAt` - Message timestamp

### Calls Table
- `id` - Primary key (UUID)
- `callerId` - Foreign key to users table
- `receiverId` - Foreign key to users table
- `roomId` - Unique call room identifier
- `status` - Call status (initiated/ringing/answered/ended)
- `type` - Call type (video/audio)
- `startedAt` - Call start time
- `duration` - Call duration in seconds
- `createdAt` - Call creation timestamp

## 🌐 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/profile` - Update user profile
- `PUT /api/users/status` - Update user status
- `GET /api/users/search` - Search users

### Messages
- `GET /api/messages/:roomId` - Get messages for room
- `POST /api/messages` - Send message
- `PUT /api/messages/:id/read` - Mark message as read

### Calls
- `GET /api/calls` - Get call history
- `POST /api/calls` - Create new call
- `PUT /api/calls/:id/status` - Update call status
- `GET /api/calls/room/:roomId` - Get call by room ID

## 🔒 Security Features

- **JWT Authentication** - Secure token-based authentication
- **Password Hashing** - bcryptjs for secure password storage
- **CORS Protection** - Configured for specific origins
- **Rate Limiting** - Protection against abuse
- **Input Validation** - Joi validation for all inputs
- **SQL Injection Protection** - TypeORM parameterized queries

## 🚀 Deployment

### Backend Deployment
1. Build the application: `npm run build`
2. Set production environment variables
3. Deploy to your preferred platform (Heroku, AWS, DigitalOcean, etc.)

### Frontend Deployment
1. Build the application: `npm run build`
2. Deploy the `dist/` folder to your hosting service
3. Update API URLs in environment files

### Database Setup
1. Create MySQL database
2. Run migrations (if any)
3. Update connection string in environment variables

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -m 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Angular team for the amazing framework
- Socket.io for real-time communication
- WebRTC for peer-to-peer video calling
- Angular Material for beautiful UI components
- TypeORM for database management

## 📞 Support

If you have any questions or need help, please:
- Open an issue on GitHub
- Check the documentation
- Review the code comments

---

**Happy Video Chatting! 🎥💬**