// ===== KINTSUGI ARCHITECTURE TEMPLATE =====

Template.kintsugiArchitecture.onRendered(function() {
  
  // Initialize scroll spy for table of contents
  Template.kintsugiArchitecture.initScrollSpy();
  
  // Process Mermaid diagrams - use the same approach that worked with the manual button
  setTimeout(() => {
    
    // Check for mermaid elements
    const mermaidElements = document.querySelectorAll('.mermaid');
    
    if (typeof mermaid !== 'undefined') {
      mermaid.run().then(() => {
      }).catch(error => {
      });
    } else {
      // Retry if Mermaid isn't ready
      setTimeout(() => {
        if (typeof mermaid !== 'undefined') {
          mermaid.run().then(() => {
          }).catch(error => {
            console.error('*** ERROR ON RETRY ***:', error);
          });
        } else {
          console.error('*** MERMAID STILL NOT AVAILABLE AFTER RETRY ***');
        }
      }, 1000);
    }
  }, 500);
});

Template.kintsugiArchitecture.events({
  'click .toc-link'(event) {
    event.preventDefault();
    const targetId = event.currentTarget.getAttribute('href').substring(1);
    const targetElement = document.getElementById(targetId);
    
    if (targetElement) {
      // Smooth scroll to section
      targetElement.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
      
      // Update active TOC link
      document.querySelectorAll('.toc-link').forEach(link => link.classList.remove('active'));
      event.currentTarget.classList.add('active');
    }
  },
  
  'click .diagram-container'(event) {
    event.preventDefault();
    const diagramContainer = event.currentTarget;
    const diagramType = diagramContainer.getAttribute('data-diagram');
    
    if (diagramType) {
      Template.kintsugiArchitecture.openDiagramModal(diagramType, diagramContainer);
    }
  },
  
  'click #close-diagram-modal, click .diagram-modal'(event) {
    if (event.target.id === 'close-diagram-modal' || event.target.classList.contains('diagram-modal')) {
      Template.kintsugiArchitecture.closeDiagramModal();
    }
  },
  
  'click #zoom-in'(event) {
    event.stopPropagation();
    Template.kintsugiArchitecture.zoomIn();
  },
  
  'click #zoom-out'(event) {
    event.stopPropagation();
    Template.kintsugiArchitecture.zoomOut();
  },
  
  'mousedown #diagram-canvas'(event) {
    Template.kintsugiArchitecture.startPan(event);
  },
  
  'wheel #diagram-canvas'(event) {
    event.preventDefault();
    event.stopPropagation();
    
    // Debug: log event properties to understand what's available
    console.log('WHEEL EVENT DEBUG:', {
      'event.deltaY': event.deltaY,
      'event.originalEvent': event.originalEvent,
      'event.originalEvent.deltaY': event.originalEvent?.deltaY,
      'event.detail': event.detail,
      'event.wheelDelta': event.wheelDelta,
      'event.originalEvent.detail': event.originalEvent?.detail,
      'event.originalEvent.wheelDelta': event.originalEvent?.wheelDelta,
      'typeof event': typeof event,
      'event.type': event.type
    });
    
    // Only reset if truly invalid (NaN or not a number), but preserve 0 as a valid value
    if (isNaN(canvasState.zoom) || typeof canvasState.zoom !== 'number') {
      canvasState.zoom = 1; // Reset to 100% if invalid
    }
    
    // Use the original event if available, fallback to wrapped event
    const originalEvent = event.originalEvent || event;
    
    // Extract deltaY with multiple fallback methods
    let deltaY = originalEvent.deltaY || originalEvent.detail || originalEvent.wheelDelta;
    
    // If still no deltaY, try from the wrapped event
    if ((deltaY === undefined || deltaY === null || deltaY === 0) && event.deltaY !== undefined) {
      deltaY = event.deltaY;
    }
    
    // If wheelDelta exists but deltaY doesn't, convert it (wheelDelta is opposite sign)
    if ((deltaY === undefined || deltaY === null) && originalEvent.wheelDelta !== undefined) {
      deltaY = -originalEvent.wheelDelta;
    }
    
    console.log('WHEEL EVENT - Final deltaY:', deltaY);
    
    // Last resort: check if this is a valid wheel event at all
    if (deltaY === undefined || deltaY === null) {
      console.warn('No deltaY found in wheel event, skipping');
      return;
    }
    
    // Convert deltaY to a simple direction (-1 for up/zoom in, 1 for down/zoom out)
    const delta = deltaY > 0 ? 1 : deltaY < 0 ? -1 : 0;
    
    if (delta === 0) {
      console.log('Delta is 0, skipping zoom');
      return; // No movement, skip
    }
    
    console.log('WHEEL EVENT - Zoom direction:', delta === 1 ? 'OUT' : 'IN', 'Delta:', delta);
    
    // Use smaller, more responsive zoom steps
    const zoomStep = 0.05; // 5% zoom steps for smooth feedback
    const newZoom = canvasState.zoom + (delta * zoomStep);
    
    // Apply zoom with bounds
    canvasState.zoom = Math.max(0.1, Math.min(8, newZoom)); // Updated max to 8 (800%)
    
    console.log('WHEEL EVENT - New zoom:', canvasState.zoom);
    
    // Remove transition temporarily for instant feedback
    const content = document.getElementById('diagram-canvas-content');
    if (content) {
      content.style.transition = 'none';
      Template.kintsugiArchitecture.updateCanvasTransform();
      // Re-enable transition after a short delay
      setTimeout(() => {
        content.style.transition = 'transform 0.1s ease';
      }, 50);
    }
  }
});

Template.kintsugiArchitecture.helpers({
  // Helper methods can be added here if needed
});

// Architecture template lifecycle methods
Template.kintsugiArchitecture.initScrollSpy = function() {
  // Implement intersection observer for scroll spy with better detection
  const observerOptions = {
    root: null,
    rootMargin: '-10% 0px -80% 0px',
    threshold: [0, 0.1, 0.5]
  };
  
  const observer = new IntersectionObserver((entries) => {
    // Find the section that's most visible
    let mostVisible = null;
    let maxRatio = 0;
    
    entries.forEach(entry => {
      if (entry.isIntersecting && entry.intersectionRatio > maxRatio) {
        maxRatio = entry.intersectionRatio;
        mostVisible = entry.target;
      }
    });
    
    if (mostVisible) {
      // Update active TOC link
      const targetId = mostVisible.id;
      document.querySelectorAll('.toc-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-section') === targetId) {
          link.classList.add('active');
        }
      });
    }
  }, observerOptions);
  
  // Observe all content sections
  document.querySelectorAll('.content-section').forEach(section => {
    observer.observe(section);
  });
  
  // Store observer for cleanup
  this.scrollObserver = observer;
};

Template.kintsugiArchitecture.initDiagrams = function() {
  // Wait for Mermaid to be ready and DOM to be stable
  const checkAndRender = () => {
    if (typeof mermaid !== 'undefined') {
      this.renderDiagrams();
    } else {
      setTimeout(checkAndRender, 500);
    }
  };
  
  // Start checking after a short delay
  setTimeout(checkAndRender, 100);
};

Template.kintsugiArchitecture.renderDiagrams = function() {
  const diagrams = [
    {
      id: 'system-overview-diagram',
      content: `graph TB
        subgraph "Your Existing Platform"
          direction TB
          YP1["👥 Client Management<br/>User accounts, billing, support"]
          YP2["💼 Core Business Logic<br/>Your main product/service"]
          YP3["🎨 User Interface<br/>Web app, mobile, API"]
          YP4["🔐 Authentication & Security<br/>User auth, permissions"]
        end
        
        subgraph "Kintsugi Integration Layer"
          direction TB
          IL1["🔌 API Integration<br/>RESTful endpoints + SDK"]
          IL2["🔄 Data Sync<br/>Organization & product mapping"]
          IL3["📊 Tax Processing<br/>Real-time calculations"]
          IL4["📋 Compliance Automation<br/>Filing & reporting"]
        end
        
        subgraph "Kintsugi Tax Platform"
          direction TB
          KP1["⚡ Tax Calculation Engine<br/>Real-time tax rates & rules"]
          KP2["🗺️ Nexus Management<br/>Multi-state registrations"]
          KP3["📄 Filing Automation<br/>Returns preparation & submission"]
          KP4["🏛️ Compliance Database<br/>Audit trails & reporting"]
        end
        
        subgraph "Business Benefits"
          direction TB
          BB1["💰 Revenue Growth<br/>$2K-5K ARR per client"]
          BB2["🎯 Client Retention<br/>25-40% churn reduction"]
          BB3["⚙️ Operational Efficiency<br/>95% error reduction"]
          BB4["📈 Market Expansion<br/>Enterprise-ready compliance"]
        end
        
        YP1 --> IL1
        YP2 --> IL2
        YP3 --> IL3
        YP4 --> IL4
        
        IL1 --> KP1
        IL2 --> KP2
        IL3 --> KP3
        IL4 --> KP4
        
        KP1 --> BB1
        KP2 --> BB2
        KP3 --> BB3
        KP4 --> BB4
        
        classDef yourPlatform fill:#e3f2fd,stroke:#1976d2,stroke-width:3px
        classDef integration fill:#fff3e0,stroke:#f57c00,stroke-width:3px
        classDef kintsugi fill:#e8f5e8,stroke:#388e3c,stroke-width:3px
        classDef benefits fill:#f3e5f5,stroke:#7b1fa2,stroke-width:3px
        
        class YP1,YP2,YP3,YP4 yourPlatform
        class IL1,IL2,IL3,IL4 integration
        class KP1,KP2,KP3,KP4 kintsugi
        class BB1,BB2,BB3,BB4 benefits`
    },
    {
      id: 'integration-flow-diagram',
      content: `sequenceDiagram
        participant C as 🏢 Client Business
        participant P as 🖥️ Your Platform
        participant K as ⚡ Kintsugi API
        participant T as 🏛️ Tax Authorities
        
        Note over C,T: 📋 Phase 1: Client Onboarding & Setup
        
        C->>P: 📝 Sign up for tax compliance services
        Note right of P: Create tax infrastructure
        P->>K: POST /organizations<br/>{"business_name": "Acme Corp"}
        K-->>P: ✅ organization_id: "org_123"
        P->>K: POST /api-keys<br/>{"organization_id": "org_123"}
        K-->>P: 🔑 api_key: "key_abc"
        
        Note right of P: Establish nexus presence
        P->>K: POST /registrations<br/>{"state": "CA", "start_date": "2024-01-01"}
        K-->>P: ✅ Registration ID: "reg_456"
        P->>K: POST /registrations<br/>{"state": "NY", "start_date": "2024-03-01"}
        K-->>P: ✅ Registration ID: "reg_789"
        
        Note right of P: Setup product catalog
        P->>K: POST /products<br/>{"name": "Widget", "category": "PHYSICAL"}
        K-->>P: ✅ Product created with tax rules
        P-->>C: 🎉 Tax compliance setup complete!
        
        Note over C,T: 💰 Phase 2: Transaction Processing
        
        C->>P: 🛒 Customer places order ($100, shipping to CA)
        Note right of P: Calculate tax before payment
        P->>K: POST /tax/estimate<br/>{"amount": 100, "ship_to": "CA"}
        K-->>P: 💸 Tax: $8.75 (8.75% CA rate)
        P-->>C: 💳 Total: $108.75 (including tax)
        
        C->>P: ✅ Payment confirmed
        Note right of P: Record for compliance
        P->>K: POST /transactions<br/>{"amount": 100, "tax": 8.75}
        K-->>P: 📋 Transaction recorded for filing
        P-->>C: 📦 Order confirmed & shipped
        
        Note over C,T: 📊 Phase 3: Compliance & Filing
        
        Note right of P: Monthly compliance check
        P->>K: GET /filings<br/>{"period": "2024-03"}
        K-->>P: 📄 Filing status: READY
        P->>K: PUT /filings/fil_123/approve
        K-->>P: ✅ Filing approved
        K->>T: 📤 Automated filing submission
        T-->>K: ✅ Filing accepted
        K-->>P: 🎯 Compliance maintained
        P-->>C: 📈 Monthly compliance report`
    },
    {
      id: 'client-lifecycle-diagram',
      content: `graph LR
        subgraph "Phase 1: Discovery & Setup"
          A[Client Signup] --> B[Organization Creation]
          B --> C[API Key Generation]
          C --> D[Nexus Registration]
          D --> E[Product Catalog Setup]
        end
        
        subgraph "Phase 2: Operations"
          E --> F[Tax Calculations]
          F --> G[Transaction Recording]
          G --> H[Ongoing Monitoring]
        end
        
        subgraph "Phase 3: Compliance"
          H --> I[Automated Filings]
          I --> J[Compliance Reports]
          J --> K[Audit Support]
        end
        
        classDef setup fill:#fff3e0,stroke:#f57c00,stroke-width:2px
        classDef operations fill:#e3f2fd,stroke:#1976d2,stroke-width:2px
        classDef compliance fill:#e8f5e8,stroke:#388e3c,stroke-width:2px
        
        class A,B,C,D,E setup
        class F,G,H operations
        class I,J,K compliance`
    },
    {
      id: 'data-flow-diagram',
      content: `graph TD
        subgraph "Data Input"
          DI1[Transaction Data]
          DI2[Customer Address]
          DI3[Product Information]
          DI4[Business Location]
        end
        
        subgraph "Processing Engine"
          PE1[Tax Rate Lookup]
          PE2[Jurisdiction Determination]
          PE3[Tax Calculation]
          PE4[Compliance Validation]
        end
        
        subgraph "Data Output"
          DO1[Tax Amount]
          DO2[Line Item Details]
          DO3[Audit Trail]
          DO4[Filing Data]
        end
        
        DI1 --> PE1
        DI2 --> PE2
        DI3 --> PE3
        DI4 --> PE4
        
        PE1 --> DO1
        PE2 --> DO2
        PE3 --> DO3
        PE4 --> DO4
        
        classDef input fill:#ffebee,stroke:#c62828,stroke-width:2px
        classDef processing fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px
        classDef output fill:#e8f5e8,stroke:#2e7d32,stroke-width:2px
        
        class DI1,DI2,DI3,DI4 input
        class PE1,PE2,PE3,PE4 processing
        class DO1,DO2,DO3,DO4 output`
    }
  ];
  
  // Create each diagram
  // Check if Mermaid is available
  
  if (typeof mermaid === 'undefined') {
    console.error('Mermaid library not loaded');
    diagrams.forEach(diagram => {
      const container = document.getElementById(diagram.id);
      if (container) {
        container.innerHTML = '<div class="notification is-warning"><p><strong>⚠️ Mermaid Not Loaded</strong></p><p>Diagram library is not available. Please check the CDN connection.</p></div>';
      }
    });
    return;
  }

  // Initialize mermaid with simpler configuration
  try {
    mermaid.initialize({ 
      startOnLoad: false,
      theme: 'base',
      themeVariables: {
        primaryColor: '#00d1b2',
        primaryTextColor: '#ffffff',
        primaryBorderColor: '#00d1b2',
        lineColor: '#ffffff',
        sectionBkgColor: '#363636',
        secondaryColor: '#48c78e',
        tertiaryColor: '#ffdd57',
        background: '#1a1a1a',
        mainBkg: '#363636',
        secondBkg: '#404040'
      },
      flowchart: {
        htmlLabels: true,
        curve: 'basis'
      },
      sequence: {
        diagramMarginX: 50,
        diagramMarginY: 10,
        actorMargin: 50,
        width: 150,
        height: 65,
        boxMargin: 10,
        boxTextMargin: 5,
        noteMargin: 10,
        messageMargin: 35
      }
    });
  } catch (error) {
    console.error('Mermaid initialization error:', error);
  }

  // Render each diagram individually
  diagrams.forEach((diagram, index) => {
    const container = document.getElementById(diagram.id);
    if (container) {
      try {
        
        // Clear container
        container.innerHTML = '';
        
        // Create a unique ID for this diagram instance
        const diagramElementId = `${diagram.id}-mermaid-${index}`;
        
        // Create diagram element
        const diagramElement = document.createElement('div');
        diagramElement.className = 'mermaid';
        diagramElement.id = diagramElementId;
        diagramElement.textContent = diagram.content;
        
        container.appendChild(diagramElement);
        
        // Render using mermaid
        mermaid.render(diagramElementId + '-svg', diagram.content).then(result => {
          container.innerHTML = result.svg;
        }).catch(error => {
          console.error(`Failed to render diagram ${diagram.id}:`, error);
          container.innerHTML = `<div class="notification is-danger"><p><strong>⚠️ Rendering Error</strong></p><p>Failed to render ${diagram.id}. Error: ${error.message}</p></div>`;
        });
        
      } catch (error) {
        console.error(`Error setting up diagram ${diagram.id}:`, error);
        container.innerHTML = `<div class="notification is-warning"><p><strong>📊 Setup Error</strong></p><p>Error setting up diagram: ${error.message}</p></div>`;
      }
    } else {
      console.warn(`Container not found for diagram: ${diagram.id}`);
    }
  });
};

Template.kintsugiArchitecture.onDestroyed(function() {
  // Clean up scroll observer
  if (this.scrollObserver) {
    this.scrollObserver.disconnect();
  }
});

// ===== DIAGRAM MODAL FUNCTIONS =====

// Canvas state
let canvasState = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  isPanning: false,
  startX: 0,
  startY: 0
};

Template.kintsugiArchitecture.openDiagramModal = function(diagramType, originalContainer) {
  const modal = document.getElementById('diagram-modal');
  const modalContent = document.getElementById('modal-diagram-content');
  
  if (!modal || !modalContent) {
    console.error('Modal elements not found');
    return;
  }
  
  // Find the diagram content based on diagram type
  let diagramContent = '';
  
  switch(diagramType) {
    case 'system-overview':
      diagramContent = `graph TB
    subgraph "Your Existing Platform"
        direction TB
        YP1["👥 Client Management<br/>User accounts, billing, support"]
        YP2["💼 Core Business Logic<br/>Your main product/service"]
        YP3["🎨 User Interface<br/>Web app, mobile, API"]
        YP4["🔐 Authentication & Security<br/>User auth, permissions"]
    end
    
    subgraph "Kintsugi Integration Layer"
        direction TB
        IL1["🔌 API Integration<br/>RESTful endpoints + SDK"]
        IL2["🔄 Data Sync<br/>Organization & product mapping"]
        IL3["📊 Tax Processing<br/>Real-time calculations"]
        IL4["📋 Compliance Automation<br/>Filing & reporting"]
    end
    
    subgraph "Kintsugi Tax Platform"
        direction TB
        KP1["⚡ Tax Calculation Engine<br/>Real-time tax rates & rules"]
        KP2["🗺️ Nexus Management<br/>Multi-state registrations"]
        KP3["📄 Filing Automation<br/>Returns preparation & submission"]
        KP4["🏛️ Compliance Database<br/>Audit trails & reporting"]
    end
    
    subgraph "Business Benefits"
        direction TB
        BB1["💰 Revenue Growth<br/>$2K-5K ARR per client"]
        BB2["🎯 Client Retention<br/>25-40% churn reduction"]
        BB3["⚙️ Operational Efficiency<br/>95% error reduction"]
        BB4["📈 Market Expansion<br/>Enterprise-ready compliance"]
    end
    
    YP1 --> IL1
    YP2 --> IL2
    YP3 --> IL3
    YP4 --> IL4
    
    IL1 --> KP1
    IL2 --> KP2
    IL3 --> KP3
    IL4 --> KP4
    
    KP1 --> BB1
    KP2 --> BB2
    KP3 --> BB3
    KP4 --> BB4
    
    classDef yourPlatform fill:#e3f2fd,stroke:#1976d2,stroke-width:3px
    classDef integration fill:#fff3e0,stroke:#f57c00,stroke-width:3px
    classDef kintsugi fill:#e8f5e8,stroke:#388e3c,stroke-width:3px
    classDef benefits fill:#f3e5f5,stroke:#7b1fa2,stroke-width:3px
    
    class YP1,YP2,YP3,YP4 yourPlatform
    class IL1,IL2,IL3,IL4 integration
    class KP1,KP2,KP3,KP4 kintsugi
    class BB1,BB2,BB3,BB4 benefits`;
      break;
    case 'client-lifecycle':
      diagramContent = `graph LR
        subgraph "Phase 1: Discovery & Setup"
          A["🏢 New Client<br/>Onboarding"] --> B["📋 Organization<br/>Creation"]
          B --> C["🔑 API Key<br/>Generation"]
          C --> D["📍 Nexus State<br/>Registration"]
          D --> E["📦 Product Catalog<br/>Setup"]
        end
        
        subgraph "Phase 2: Operations"
          E --> F["💰 Tax Calculations<br/>(Real-time)"]
          F --> G["📊 Transaction<br/>Recording"]
          G --> H["📈 Compliance<br/>Monitoring"]
        end
        
        subgraph "Phase 3: Compliance"
          H --> I["📋 Filing<br/>Preparation"]
          I --> J["✅ Filing<br/>Approval"]
          J --> K["📤 Government<br/>Submission"]
          K --> L["✨ Filing<br/>Confirmation"]
        end
        
        subgraph "Phase 4: Ongoing Management"
          L --> M["🔄 Periodic<br/>Reviews"]
          M --> N["⚙️ Settings<br/>Updates"]
          N --> O["📈 Growth<br/>Scaling"]
          O --> F
        end
        
        style A fill:#e1f5fe
        style F fill:#f3e5f5
        style I fill:#e8f5e8
        style M fill:#fff3e0`;
      break;
    case 'data-flow':
      diagramContent = `sequenceDiagram
        participant YP as Your Platform
        participant KI as Kintsugi Integration Layer
        participant KA as Kintsugi API
        participant KT as Kintsugi Tax Engine
        participant GS as Government Systems
        
        Note over YP,GS: Client Onboarding Flow
        YP->>KI: Create new client
        KI->>KA: POST /organizations
        KA->>KT: Setup tax entity
        KT-->>KA: Organization ID + API Key
        KA-->>KI: Credentials response
        KI-->>YP: Client ready for operations
        
        Note over YP,GS: Product Catalog Setup
        YP->>KI: Sync product catalog
        KI->>KA: POST /products (batch)
        KA->>KT: Register taxable items
        KT-->>KA: Product classifications
        KA-->>KI: Catalog confirmation
        KI-->>YP: Products ready for tax calculation
        
        Note over YP,GS: Real-time Tax Calculation
        YP->>KI: Calculate tax for transaction
        KI->>KA: POST /calculate
        KA->>KT: Process tax rules
        KT-->>KA: Tax amount + breakdown
        KA-->>KI: Calculation response
        KI-->>YP: Tax applied to transaction
        
        Note over YP,GS: Compliance & Filing
        KT->>KA: Generate filing data
        KA->>KI: Filing ready notification
        KI->>YP: Review & approve filing
        YP->>KI: Filing approval
        KI->>KA: PUT /filings/{id}/approve
        KA->>GS: Submit to tax authorities
        GS-->>KA: Filing confirmation
        KA-->>KI: Compliance complete
        KI-->>YP: Filing status update`;
      break;
    case 'integration-flow':
      diagramContent = `sequenceDiagram
    participant C as 🏢 Client Business
    participant P as 🖥️ Your Platform
    participant K as ⚡ Kintsugi API
    participant T as 🏛️ Tax Authorities
    
    Note over C,T: 🚀 Phase 1: Client Onboarding
    
    C->>P: 📝 Signs up for services
    Note right of P: Setup tax compliance
    P->>K: POST /organizations<br/>{"business_name": "Acme Corp"}
    K-->>P: 🆔 organization_id + credentials
    P->>K: POST /registrations<br/>{"state": "CA", "business_type": "LLC"}
    K-->>P: ✅ Nexus registration complete
    P->>K: POST /products<br/>{"name": "Widget", "category": "PHYSICAL"}
    K-->>P: 📦 Product catalog setup
    P-->>C: 🎯 Ready for tax-compliant sales
    
    Note over C,T: 💰 Phase 2: Transaction Processing
    
    C->>P: 🛒 Customer places order ($100, shipping to CA)
    Note right of P: Calculate tax before payment
    P->>K: POST /tax/estimate<br/>{"amount": 100, "ship_to": "CA"}
    K-->>P: 💸 Tax: $8.75 (8.75% CA rate)
    P-->>C: 💳 Total: $108.75 (including tax)
    
    C->>P: ✅ Payment confirmed
    Note right of P: Record for compliance
    P->>K: POST /transactions<br/>{"amount": 100, "tax": 8.75}
    K-->>P: 📋 Transaction recorded for filing
    P-->>C: 📦 Order confirmed & shipped
    
    Note over C,T: 📊 Phase 3: Compliance & Filing
    
    Note right of P: Monthly compliance check
    P->>K: GET /filings<br/>{"period": "2024-03"}
    K-->>P: 📄 Filing status: READY
    P->>K: PUT /filings/fil_123/approve
    K-->>P: ✅ Filing approved
    K->>T: 📤 Automated filing submission
    T-->>K: ✅ Filing accepted
    K-->>P: 🎯 Compliance maintained
    P-->>C: 📈 Monthly compliance report`;
      break;
    default:
      console.error('Unknown diagram type:', diagramType);
      return;
  }
  
  if (diagramContent) {
    // Create a new diagram element
    const newDiagram = document.createElement('div');
    newDiagram.className = 'mermaid';
    newDiagram.id = 'modal-' + diagramType + '-diagram-' + Date.now();
    newDiagram.textContent = diagramContent;
    
    // Clear modal content and add the new diagram
    modalContent.innerHTML = '';
    modalContent.appendChild(newDiagram);
    
    // Reset canvas state
    canvasState = {
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
      isPanning: false,
      startX: 0,
      startY: 0
    };
    
    // Show modal
    modal.classList.add('is-active');
    document.body.style.overflow = 'hidden';
    
    // Re-render the diagram in the modal
    setTimeout(() => {
      if (typeof mermaid !== 'undefined') {
        
        // Use mermaid.render() instead of mermaid.run() for better control
        const uniqueId = 'modal-diagram-' + Date.now();
        mermaid.render(uniqueId, diagramContent).then(result => {
          modalContent.innerHTML = result.svg;
          
          // Wait for the SVG to be in the DOM and sized
          setTimeout(() => {
            Template.kintsugiArchitecture.fitDiagramToView();
            Template.kintsugiArchitecture.updateCanvasTransform();
          }, 500);
        }).catch(error => {
          console.error('Error rendering modal diagram:', error);
          // Fallback to the old method
          mermaid.run().then(() => {
            setTimeout(() => {
              Template.kintsugiArchitecture.fitDiagramToView();
              Template.kintsugiArchitecture.updateCanvasTransform();
            }, 500);
          }).catch(fallbackError => {
            console.error('Fallback rendering also failed:', fallbackError);
          });
        });
      }
    }, 100);
  }
};

Template.kintsugiArchitecture.closeDiagramModal = function() {
  const modal = document.getElementById('diagram-modal');
  if (modal) {
    modal.classList.remove('is-active');
    document.body.style.overflow = ''; // Restore scrolling
    
    // Clear modal content
    const modalContent = document.getElementById('modal-diagram-content');
    if (modalContent) {
      modalContent.innerHTML = '';
    }
  }
};

// ===== CANVAS MANIPULATION FUNCTIONS =====

Template.kintsugiArchitecture.fitDiagramToView = function() {
  const canvas = document.getElementById('diagram-canvas');
  const content = document.getElementById('diagram-canvas-content');
  // Look for SVG in both .mermaid wrapper and directly in content
  let diagram = content?.querySelector('.mermaid svg') || content?.querySelector('svg');
  
  if (!canvas || !content) {
    return;
  }
  
  if (!diagram) {
    // Retry after a short delay
    setTimeout(() => {
      Template.kintsugiArchitecture.fitDiagramToView();
    }, 300);
    return;
  }
  
  const canvasRect = canvas.getBoundingClientRect();
  
  // Force layout recalculation
  diagram.style.display = 'block';
  const diagramRect = diagram.getBoundingClientRect();
  
  
  // If diagram size is still 0, use the SVG's viewBox or natural dimensions
  let diagramWidth = diagramRect.width;
  let diagramHeight = diagramRect.height;
  
  if (diagramWidth === 0 || diagramHeight === 0) {
    const viewBox = diagram.getAttribute('viewBox');
    if (viewBox) {
      const [, , width, height] = viewBox.split(' ').map(Number);
      diagramWidth = width;
      diagramHeight = height;
    } else {
      // Default fallback
      diagramWidth = 800;
      diagramHeight = 600;
    }
  }
  
  // Calculate scale to fit diagram in view with some padding
  const scaleX = (canvasRect.width * 0.8) / diagramWidth;
  const scaleY = (canvasRect.height * 0.8) / diagramHeight;
  const scale = Math.min(scaleX, scaleY, 1); // Don't scale up beyond 100%
  
  canvasState.zoom = scale;
  canvasState.offsetX = 0;
  canvasState.offsetY = 0;
  
};

Template.kintsugiArchitecture.updateCanvasTransform = function() {
  const content = document.getElementById('diagram-canvas-content');
  const zoomLevel = document.getElementById('zoom-level');
  
  // Only reset if truly invalid (preserve 0 as valid)
  if (isNaN(canvasState.zoom) || typeof canvasState.zoom !== 'number') {
    canvasState.zoom = 1;
  }
  if (isNaN(canvasState.offsetX) || typeof canvasState.offsetX !== 'number') {
    canvasState.offsetX = 0;
  }
  if (isNaN(canvasState.offsetY) || typeof canvasState.offsetY !== 'number') {
    canvasState.offsetY = 0;
  }
  
  if (content) {
    const transform = `translate(-50%, -50%) translate(${canvasState.offsetX}px, ${canvasState.offsetY}px) scale(${canvasState.zoom})`;
    content.style.transform = transform;
  }
  
  if (zoomLevel) {
    const percentage = Math.round(canvasState.zoom * 100);
    zoomLevel.textContent = (isNaN(percentage) ? 100 : percentage) + '%';
  }
};

Template.kintsugiArchitecture.zoomIn = function() {
  // Only reset if truly invalid (preserve valid zoom values)
  if (isNaN(canvasState.zoom) || typeof canvasState.zoom !== 'number') {
    canvasState.zoom = 1;
  }
  
  const oldZoom = canvasState.zoom;
  canvasState.zoom = Math.min(canvasState.zoom * 1.3, 8); // Max 300%, slightly bigger steps for buttons
  Template.kintsugiArchitecture.updateCanvasTransform();
};

Template.kintsugiArchitecture.zoomOut = function() {
  // Only reset if truly invalid (preserve valid zoom values)
  if (isNaN(canvasState.zoom) || typeof canvasState.zoom !== 'number') {
    canvasState.zoom = 1;
  }
  
  const oldZoom = canvasState.zoom;
  canvasState.zoom = Math.max(canvasState.zoom / 1.3, 0.1); // Min 10%, slightly bigger steps for buttons
  Template.kintsugiArchitecture.updateCanvasTransform();
};

Template.kintsugiArchitecture.startPan = function(event) {
  if (event.button !== 0) return; // Only left mouse button
  
  canvasState.isPanning = true;
  canvasState.startX = event.clientX - canvasState.offsetX;
  canvasState.startY = event.clientY - canvasState.offsetY;
  
  const canvas = document.getElementById('diagram-canvas');
  canvas.classList.add('panning');
  
  const handleMouseMove = (e) => {
    if (!canvasState.isPanning) return;
    
    canvasState.offsetX = e.clientX - canvasState.startX;
    canvasState.offsetY = e.clientY - canvasState.startY;
    Template.kintsugiArchitecture.updateCanvasTransform();
  };
  
  const handleMouseUp = () => {
    canvasState.isPanning = false;
    canvas.classList.remove('panning');
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  };
  
  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('mouseup', handleMouseUp);
  
  event.preventDefault();
};