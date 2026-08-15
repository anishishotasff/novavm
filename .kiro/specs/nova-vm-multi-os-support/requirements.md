# Requirements Document

## Introduction

NovaVM is a multi-operating-system virtualization platform that provides a unified interface for creating, configuring, and managing virtual machines running Windows, Linux, macOS, and other compatible guest operating systems. The platform uses an OS-independent guest configuration model and a pluggable backend architecture so that new guest operating systems and virtualization backends can be added without rewriting core application logic. The UI dynamically reflects only the capabilities supported by the current host hardware, virtualization backend, and applicable licensing constraints.

---

## Glossary

- **NovaVM**: The virtualization platform being specified in this document.
- **Guest OS**: The operating system installed and running inside a virtual machine.
- **Host**: The physical machine on which NovaVM runs.
- **VM**: A virtual machine managed by NovaVM.
- **Backend**: A pluggable virtualization engine (e.g., Windows Hypervisor Platform, Apple Virtualization Framework) that NovaVM uses to create and run VMs.
- **ISO**: A disk image file used as installation media for a guest OS.
- **OS_Detector**: The NovaVM subsystem responsible for analyzing an ISO and identifying guest OS metadata.
- **OS_Selector**: The UI component in the VM creation wizard that allows the user to choose a guest operating system.
- **VM_Library**: The dashboard view that lists all VMs and their current states.
- **Guest_Config**: The OS-independent configuration model that describes a VM's guest OS, hardware, firmware, and resource settings.
- **Capability_Detector**: The NovaVM subsystem that queries host hardware, backend, and licensing state to determine which guest OS categories are supported.
- **Firmware**: The virtual firmware used to boot a guest VM (e.g., UEFI, BIOS).
- **vTPM**: A virtual Trusted Platform Module.
- **Secure_Boot**: A firmware security feature that prevents unauthorized boot loaders from running.
- **Architecture**: The CPU instruction set architecture of the guest or host (e.g., x86_64, ARM64).

---

## Requirements

---

### Requirement 1: OS-Independent Guest Configuration Model

**User Story:** As a NovaVM developer, I want a single unified guest configuration model, so that adding a new guest operating system does not require duplicating VM management logic.

#### Acceptance Criteria

1. THE NovaVM SHALL represent every VM using a `Guest_Config` that contains at minimum the following fields: `GuestOS`, `OSFamily`, `OSVersion`, `Architecture`, `Firmware`, `CPU`, `RAM`, `Storage`, `Network`, `Display`, and `Security`.
2. THE NovaVM SHALL NOT maintain separate, duplicated VM management systems per guest operating system.
3. WHEN a new guest OS backend is registered, THE NovaVM SHALL apply the same VM lifecycle controls (create, start, stop, pause, resume, delete, snapshot, import, export) to that guest OS without requiring changes to the core VM management layer.
4. THE NovaVM SHALL use a pluggable backend interface so that each virtualization backend (Windows Hypervisor Platform, Apple Virtualization Framework, and future backends) is isolated behind a common API.

---

### Requirement 2: Pluggable Backend Architecture

**User Story:** As a NovaVM developer, I want a pluggable virtualization backend interface, so that platform-specific virtualization engines can be added, replaced, or disabled independently.

#### Acceptance Criteria

1. THE NovaVM SHALL define a backend interface that each virtualization engine implements to provide: VM creation, VM start, VM stop, VM pause, VM resume, VM deletion, capability enumeration, and supported guest OS enumeration.
2. WHEN a backend is unavailable on the current host, THE NovaVM SHALL disable that backend and SHALL NOT expose unsupported guest OS categories to the user.
3. THE NovaVM SHALL isolate the macOS virtualization backend from all other backends so that a failure or absence of the macOS backend does not affect Windows or Linux VM operations.
4. WHEN NovaVM starts, THE Capability_Detector SHALL query each registered backend and SHALL produce a capability manifest describing which guest OS categories, architectures, firmware types, and security features are available on the current host.

---

### Requirement 3: Windows Guest OS Support

**User Story:** As a user, I want to create and run Windows VMs from legitimate installation media, so that I can use Windows in a virtualized environment.

#### Acceptance Criteria

1. WHEN a user provides a Windows ISO, THE NovaVM SHALL create a Windows VM using virtual hardware that includes: UEFI firmware, virtual CPU, virtual RAM, virtual disk, virtual network adapter, virtual display, keyboard, mouse, and audio.
2. WHERE the host backend supports Secure Boot, THE NovaVM SHALL offer Secure Boot as a configurable option for Windows VMs.
3. WHERE the host backend supports a virtual TPM, THE NovaVM SHALL offer vTPM as a configurable option for Windows VMs.
4. WHEN the OS_Detector identifies an ISO as a Windows installation image, THE NovaVM SHALL pre-populate the VM creation form with recommended defaults appropriate for that Windows version.
5. THE NovaVM SHALL NOT bypass, circumvent, or disable Windows licensing, activation, or security mechanisms.

---

### Requirement 4: Linux Guest OS Support

**User Story:** As a user, I want to create and run Linux VMs from user-provided ISO files, so that I can run Linux distributions in a virtualized environment.

#### Acceptance Criteria

1. WHEN a user provides a Linux ISO, THE NovaVM SHALL support creating a VM that boots from that ISO regardless of whether the distribution is in the NovaVM known-distribution list.
2. THE NovaVM SHALL include recommended VM configuration presets for the following distributions: Ubuntu, Debian, Fedora, Arch Linux, Linux Mint, Kali Linux, and openSUSE.
3. WHEN the OS_Detector identifies the Linux distribution of a provided ISO, THE NovaVM SHALL pre-populate the VM creation form with the recommended configuration preset for that distribution.
4. WHEN the OS_Detector does not recognize the distribution, THE NovaVM SHALL present an "Other Linux" option that allows the user to boot the ISO with a generic Linux configuration.
5. WHILE a Linux VM is being configured, THE NovaVM SHALL allow the user to manually override all hardware and firmware settings regardless of the selected distribution preset.
6. THE NovaVM SHALL NOT hard-code the application to refuse ISO files from distributions not included in the preset list.

---

### Requirement 5: macOS Guest OS Support

**User Story:** As a user on a supported host platform, I want to create and run macOS VMs through legitimate virtualization, so that I can use macOS in a virtualized environment without violating Apple's terms.

#### Acceptance Criteria

1. WHEN the Capability_Detector determines that the host and backend support legitimate macOS virtualization, THE OS_Selector SHALL present macOS as an available guest OS category.
2. WHEN the Capability_Detector determines that the host or backend does not support macOS virtualization, THE OS_Selector SHALL display macOS as unavailable and SHALL show a clear explanation of the requirements that are not met.
3. THE NovaVM SHALL NOT bypass Apple's virtualization restrictions, circumvent Apple's software license agreement, modify macOS to defeat security mechanisms, spoof restricted Apple hardware identifiers, download unauthorized macOS installation images, or circumvent macOS activation or security controls.
4. THE NovaVM SHALL NOT provide Hackintosh configuration options or any mechanism that enables running macOS on non-Apple-authorized hardware outside of legitimate virtualization APIs.
5. THE NovaVM SHALL isolate all macOS backend code so that macOS-specific logic does not affect the behavior of Windows or Linux VM operations.

---

### Requirement 6: ISO-Based OS Detection

**User Story:** As a user, I want NovaVM to automatically identify the operating system on an ISO I provide, so that I receive appropriate VM configuration recommendations without manual lookup.

#### Acceptance Criteria

1. WHEN the user selects an ISO file, THE OS_Detector SHALL attempt to identify the OS family, distribution, version, CPU architecture, boot method, and recommended hardware configuration from that ISO.
2. WHEN the OS_Detector successfully identifies the ISO, THE NovaVM SHALL display the detected OS information to the user and SHALL pre-populate the VM creation form with appropriate recommended settings.
3. WHEN the OS_Detector cannot identify the ISO, THE NovaVM SHALL display an "Unknown Operating System" status and SHALL allow the user to proceed with a Generic VM configuration.
4. THE NovaVM SHALL NOT prevent a user from using an ISO that the OS_Detector cannot identify, provided the ISO is otherwise compatible with the selected backend.
5. WHEN detection fails, THE NovaVM SHALL allow the user to manually select the OS family and configure all supported VM settings.

---

### Requirement 7: OS Selection UI in VM Creation Wizard

**User Story:** As a user, I want a clear and polished OS selection screen in the VM creation wizard, so that I can easily choose the type of guest OS I want to install.

#### Acceptance Criteria

1. THE OS_Selector SHALL present the following top-level guest OS categories: Windows, Linux, macOS, and Other.
2. WHEN the user selects Linux, THE OS_Selector SHALL present a distribution sub-selection list that includes at minimum: Ubuntu, Debian, Fedora, Arch Linux, Linux Mint, Kali Linux, openSUSE, and Other Linux.
3. THE OS_Selector SHALL display each category using original or platform-neutral icons and SHALL NOT reproduce or copy proprietary UI assets from any operating system vendor.
4. WHEN the Capability_Detector reports that a guest OS category is unsupported on the current host, THE OS_Selector SHALL render that category as visually disabled and SHALL display a tooltip or inline message explaining why it is unavailable.
5. WHEN the user selects a guest OS category that is supported, THE OS_Selector SHALL enable the user to proceed to the next step of the VM creation wizard.

---

### Requirement 8: Capability Detection and Dynamic UI

**User Story:** As a user, I want the NovaVM interface to accurately reflect only the capabilities supported on my machine, so that I am never offered options that will fail at runtime.

#### Acceptance Criteria

1. WHEN NovaVM starts, THE Capability_Detector SHALL evaluate host hardware, the active virtualization backend, guest CPU architecture compatibility, and applicable licensing requirements to produce a current capability manifest.
2. THE NovaVM SHALL derive all guest OS availability, firmware options, and security feature availability displayed in the UI exclusively from the current capability manifest.
3. THE NovaVM SHALL NOT claim or imply that all guest operating systems are supported on every host.
4. WHEN the capability manifest changes (e.g., a backend becomes available after installation), THE Capability_Detector SHALL update the capability manifest and THE NovaVM SHALL reflect the updated capabilities in the UI without requiring an application restart where technically feasible.

---

### Requirement 9: VM Library Dashboard

**User Story:** As a user, I want the VM library dashboard to show each VM's guest OS, running state, and resource usage at a glance, so that I can manage my VMs efficiently.

#### Acceptance Criteria

1. THE VM_Library SHALL display each VM entry with: the guest OS name, a guest OS icon, the current running state (running, stopped, paused, suspended), and a resource summary showing CPU usage percentage, RAM usage in MB or GB, and disk usage in GB.
2. THE VM_Library SHALL display appropriate action buttons for each VM based on its current running state (e.g., Start for stopped VMs, Stop and Pause for running VMs).
3. WHEN a VM's guest OS is unsupported on the current host, THE VM_Library SHALL display that VM with an "Unsupported" state label and SHALL provide a "View Requirements" action that explains what is needed to run that VM.
4. THE VM_Library SHALL apply the same layout and interaction model to all guest OS types, differentiating only by OS icon and OS-specific state labels where applicable.

---

### Requirement 10: Unified VM Lifecycle Controls Across Guest OS Types

**User Story:** As a user, I want all VM management operations to work consistently regardless of the guest OS, so that I do not need to learn a different workflow for each operating system.

#### Acceptance Criteria

1. THE NovaVM SHALL provide the following lifecycle operations for every supported guest OS: create, start, stop, force stop, pause, resume, delete, snapshot (create and restore), and settings editing.
2. THE NovaVM SHALL provide the following management features for every supported guest OS: storage management, network configuration, resource monitoring, and VM import/export.
3. WHEN a lifecycle or management operation is not available for a specific guest OS due to backend limitations, THE NovaVM SHALL display that operation as disabled with a descriptive reason rather than hiding it entirely.
4. THE NovaVM SHALL present all lifecycle and management controls using a consistent UI layout across all supported guest OS types, varying only those elements that are specific to a particular OS or backend.

---

### Requirement 11: Architecture and Firmware Compatibility Enforcement

**User Story:** As a user, I want NovaVM to validate that my selected firmware and CPU architecture are compatible before creating a VM, so that I do not end up with a non-bootable configuration.

#### Acceptance Criteria

1. WHEN the user selects a guest OS and firmware combination that is incompatible with the current host architecture, THE NovaVM SHALL display a validation error describing the incompatibility and SHALL prevent VM creation until the configuration is corrected.
2. THE Guest_Config SHALL record the guest CPU architecture, and THE NovaVM SHALL validate that the selected backend supports running the specified guest architecture on the current host before finalizing VM creation.
3. WHERE UEFI is selected as the firmware type and Secure Boot is requested, THE NovaVM SHALL verify that the backend supports Secure Boot for the chosen guest OS before enabling it.
4. IF a `Guest_Config` is imported that references an architecture or firmware not supported by the current host backend, THEN THE NovaVM SHALL surface a compatibility warning and SHALL NOT automatically start the VM.
