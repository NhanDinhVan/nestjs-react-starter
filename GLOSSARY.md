# Source Base

The shared starting point for personal projects. This glossary covers how a person gets access to an application built on it.

## Language

**User**:
A person who can use the application, identified by their email address.
_Avoid_: Account, member, customer

**Pending user**:
A **User** who has asked to **register** but has not chosen a password yet, so they cannot **log in**.
_Avoid_: Unverified user, inactive user, guest

**Session**:
One **User** being logged in on one browser or device. A **User** can have several at the same time.
_Avoid_: Login, token

**Register**:
To become a **User** by proving ownership of an email address and then choosing a password.
_Avoid_: Sign up, create account

**Log in**:
To start a **Session** by proving to be an existing **User**.
_Avoid_: Sign in, authenticate

**Log out**:
To end the current **Session** only. Other **Sessions** of the same **User** continue.
_Avoid_: Sign out

**Password reset**:
Choosing a new password by proving ownership of the **User**'s email address. It ends all of that **User**'s **Sessions**.
_Avoid_: Password change, account recovery
