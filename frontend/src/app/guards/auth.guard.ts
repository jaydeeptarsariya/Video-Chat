import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(): boolean {
    console.log('🔐 AuthGuard: Checking authentication...');
    const isAuthenticated = this.authService.isAuthenticated();
    console.log('🔐 AuthGuard: User authenticated:', isAuthenticated);
    
    if (isAuthenticated) {
      console.log('🔐 AuthGuard: Access granted');
      return true;
    } else {
      console.log('🔐 AuthGuard: Access denied, redirecting to login');
      this.router.navigate(['/login']);
      return false;
    }
  }
}


