package com.example

import android.annotation.SuppressLint
import android.os.Bundle
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Face
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import com.example.ui.theme.MyApplicationTheme
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {

    private var webView: WebView? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            MyApplicationTheme {
                var showSplash by remember { mutableStateOf(true) }
                var showCompanionGuide by remember { mutableStateOf(false) }

                // Manage Back Pressing beautifully
                DisposableEffect(Unit) {
                    val callback = object : OnBackPressedCallback(true) {
                        override fun handleOnBackPressed() {
                            if (showCompanionGuide) {
                                showCompanionGuide = false
                            } else if (webView?.canGoBack() == true) {
                                webView?.goBack()
                            } else if (!showSplash) {
                                // If inside the game, ask to return to splash
                                showSplash = true
                            } else {
                                finish()
                            }
                        }
                    }
                    onBackPressedDispatcher.addCallback(callback)
                    onDispose { callback.remove() }
                }

                Box(modifier = Modifier.fillMaxSize()) {
                    // 1. Core WebGL Game Viewport (AndroidWebView)
                    GameWebView(
                        onWebViewCreated = { webView = it },
                        modifier = Modifier.fillMaxSize()
                    )

                    // 2. Custom Native Companion Guide Panel
                    AnimatedVisibility(
                        visible = showCompanionGuide,
                        enter = slideInVertically(initialOffsetY = { it }),
                        exit = slideOutVertically(targetOffsetY = { it })
                    ) {
                        CompanionGuideSheet(onClose = { showCompanionGuide = false })
                    }

                    // 3. Immersive Splash & Loading Screen
                    AnimatedVisibility(
                        visible = showSplash,
                        enter = fadeIn(),
                        exit = fadeOut()
                    ) {
                        GameSplashScreen(
                            onStartGame = {
                                showSplash = false
                                webView?.loadUrl("file:///android_asset/game/index.html")
                            }
                        )
                    }

                    // 4. Native Floating UI Controls (Visible during gameplay)
                    if (!showSplash && !showCompanionGuide) {
                        HUDControlsOverlay(
                            onOpenCompanion = { showCompanionGuide = true },
                            onResetGame = {
                                webView?.post {
                                    webView?.loadUrl("javascript:localStorage.clear(); location.reload();")
                                }
                            }
                        )
                    }
                }
            }
        }
    }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun GameWebView(
    onWebViewCreated: (WebView) -> Unit,
    modifier: Modifier = Modifier
) {
    AndroidView(
        factory = { context ->
            WebView(context).apply {
                layoutParams = android.view.ViewGroup.LayoutParams(
                    android.view.ViewGroup.LayoutParams.MATCH_PARENT,
                    android.view.ViewGroup.LayoutParams.MATCH_PARENT
                )
                
                // Security & WebGL settings
                settings.javaScriptEnabled = true
                settings.domStorageEnabled = true
                settings.allowFileAccess = true
                settings.allowContentAccess = true
                settings.databaseEnabled = true
                settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
                
                // Responsiveness
                settings.useWideViewPort = true
                settings.loadWithOverviewMode = true
                settings.setSupportZoom(false)
                settings.setBuiltInZoomControls(false)
                
                webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(view: WebView?, url: String?): Boolean {
                        return false // keep within webview
                    }
                }
                webChromeClient = WebChromeClient()
                
                // Load Initial Blank or Cached UI
                loadUrl("file:///android_asset/game/index.html")
                onWebViewCreated(this)
            }
        },
        modifier = modifier
    )
}

@Composable
fun GameSplashScreen(onStartGame: () -> Unit) {
    var progress by remember { mutableFloatStateOf(0.0f) }
    var loadingStatus by remember { mutableStateOf("Initializing Game Engine...") }
    val scope = rememberCoroutineScope()
    var startButtonVisible by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        scope.launch {
            delay(500)
            progress = 0.25f
            loadingStatus = "Generating peaceful village terrain..."
            delay(800)
            progress = 0.55f
            loadingStatus = "Stylizing fields and planting rice seedlings..."
            delay(700)
            progress = 0.85f
            loadingStatus = "Coaxing chickens and kittens into place..."
            delay(500)
            progress = 1.0f
            loadingStatus = "Warm cozy world is ready!"
            delay(300)
            startButtonVisible = true
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(
                        Color(0xFF2E5B37), // Forest green
                        Color(0xFF132A17)  // Deep rich moss
                    )
                )
            ),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
            modifier = Modifier.padding(24.dp)
        ) {
            // Stylized Title
            Text(
                text = "GWSM",
                fontSize = 72.sp,
                fontWeight = FontWeight.ExtraBold,
                color = Color.White,
                textAlign = TextAlign.Center,
                modifier = Modifier.offset(y = (-10).dp)
            )
            Text(
                text = "GAME WASAN SIMULATOR",
                fontSize = 16.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFFFFB74D), // Soft Orange Accents
                textAlign = TextAlign.Center,
                letterSpacing = 4.sp
            )

            Spacer(modifier = Modifier.height(48.dp))

            if (!startButtonVisible) {
                // Retro Stylized Progress Bar
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.width(260.dp)
                ) {
                    LinearProgressIndicator(
                        progress = { progress },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(14.dp)
                            .clip(RoundedCornerShape(7.dp)),
                        color = Color(0xFF81C784),
                        trackColor = Color(0xFF1E3F24)
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    Text(
                        text = loadingStatus,
                        color = Color(0xFFA5D6A7),
                        fontSize = 12.sp,
                        textAlign = TextAlign.Center
                    )
                }
            } else {
                // Play Button with interactive scaling
                var isPressed by remember { mutableStateOf(false) }
                val scale by animateFloatAsState(
                    targetValue = if (isPressed) 0.92f else 1.0f,
                    animationSpec = spring(
                        dampingRatio = Spring.DampingRatioMediumBouncy,
                        stiffness = Spring.StiffnessLow
                    ),
                    label = "scale"
                )

                Button(
                    onClick = onStartGame,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFFFF9800)
                    ),
                    shape = RoundedCornerShape(20.dp),
                    elevation = ButtonDefaults.buttonElevation(
                        defaultElevation = 8.dp,
                        pressedElevation = 2.dp
                    ),
                    modifier = Modifier
                        .scale(scale)
                        .width(220.dp)
                        .height(58.dp)
                        .clickable { isPressed = !isPressed }
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center
                    ) {
                        Icon(
                            imageVector = Icons.Default.PlayArrow,
                            contentDescription = "Start",
                            tint = Color.White,
                            modifier = Modifier.size(28.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "START SIMULATION",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(60.dp))
            Text(
                text = "A Peaceful Malaysian Village Life Simulator\nOpen Source MIT License",
                color = Color(0xFF81C784),
                fontSize = 11.sp,
                textAlign = TextAlign.Center,
                lineHeight = 16.sp
            )
        }
    }
}

@Composable
fun HUDControlsOverlay(
    onOpenCompanion: () -> Unit,
    onResetGame: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .statusBarsPadding()
            .padding(16.dp),
        contentAlignment = Alignment.TopEnd
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Reset Button
            IconButton(
                onClick = onResetGame,
                modifier = Modifier
                    .background(Color(0xB31B5E20), CircleShape)
                    .border(2.dp, Color(0xFF4CAF50), CircleShape)
                    .size(42.dp)
            ) {
                Icon(
                    imageVector = Icons.Default.Refresh,
                    contentDescription = "Reset",
                    tint = Color.White,
                    modifier = Modifier.size(20.dp)
                )
            }

            // Guidebook Profile button
            IconButton(
                onClick = onOpenCompanion,
                modifier = Modifier
                    .background(Color(0xB3E65100), CircleShape)
                    .border(2.dp, Color(0xFFFF9800), CircleShape)
                    .size(42.dp)
            ) {
                Icon(
                    imageVector = Icons.Default.Info,
                    contentDescription = "Village Guide",
                    tint = Color.White,
                    modifier = Modifier.size(20.dp)
                )
            }
        }
    }
}

// Character Biography Data Class
data class CharacterBio(
    val name: String,
    val role: String,
    val description: String,
    val age: String,
    val scheduleSummary: String,
    val icon: ImageVector
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CompanionGuideSheet(onClose: () -> Unit) {
    val bios = listOf(
        CharacterBio(
            name = "Wasan",
            role = "Father • Head of Household",
            description = "Hardworking, kind, and devoted to his family. Spends his mornings tending to the community rice paddy fields and evenings watching television programs in the living room with his kids.",
            age = "42 Years Old",
            scheduleSummary = "06:00 Wake -> 08:00 Work Fields -> 17:00 Relax -> 22:00 Sleep",
            icon = Icons.Default.Face
        ),
        CharacterBio(
            name = "Jijah",
            role = "Mother • Caring Homemaker",
            description = "Always caring and nurturing. She tends to the floral garden patches, prepares delicious traditional meals at the kitchen stove, and shops for local spices and ingredients at the village market.",
            age = "39 Years Old",
            scheduleSummary = "06:00 Cook -> 11:00 Garden Well -> 16:00 Market -> 22:00 Sleep",
            icon = Icons.Default.Face
        ),
        CharacterBio(
            name = "Azka",
            role = "Older Son • Playable Character",
            description = "Curious and brave. Helps his mother water flowers and loves to play football with friends at the playground. Attends school in the mornings. You play as him by default.",
            age = "12 Years Old",
            scheduleSummary = "08:00 School -> 13:00 Football Play -> 19:00 Study -> 21:00 Sleep",
            icon = Icons.Default.Face
        ),
        CharacterBio(
            name = "Zaki",
            role = "Younger Son • Playable Sibling",
            description = "Incredibly cheerful, playful, and loves bugs! Can be instructed to follow his older brother Azka around the village, or can be switched to direct playable character via double-tapping him in the 3D scene.",
            age = "7 Years Old",
            scheduleSummary = "08:00 School -> 13:00 Follow Brother -> 18:00 Toys -> 20:00 Sleep",
            icon = Icons.Default.Face
        )
    )

    Surface(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xE60D1A0E)),
        color = Color(0xEE142716),
        contentColor = Color.White
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding()
                .padding(20.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "VILLAGE COMPANION GUIDE",
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFFFFB74D)
                    )
                    Text(
                        text = "Learn about the Wasan Family & Characters",
                        fontSize = 11.sp,
                        color = Color(0xFF81C784)
                    )
                }

                IconButton(
                    onClick = onClose,
                    modifier = Modifier.background(Color(0xFF2E5B37), CircleShape)
                ) {
                    Icon(
                        imageVector = Icons.Default.Close,
                        contentDescription = "Close",
                        tint = Color.White
                    )
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            // Quick Tutorial Box
            Card(
                colors = CardDefaults.cardColors(containerColor = Color(0xFF233B27)),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, Color(0xFF4CAF50), RoundedCornerShape(12.dp))
            ) {
                Column(modifier = Modifier.padding(12.dp)) {
                    Text(
                        text = "💡 HOW TO PLAY:",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFFFFB74D)
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "• Move using WASD / Keyboard on PC or the virtual Joystick on Mobile screens.\n" +
                               "• Double-tap / Double-click on Zaki or Azka to switch characters in real-time!\n" +
                               "• Approach Wasan, Jijah, the Garden Well, or the Football to interact.\n" +
                               "• Help each other to boost Family Relationship points and earn sweet coins!",
                        fontSize = 11.sp,
                        lineHeight = 16.sp,
                        color = Color(0xFFC8E6C9)
                    )
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.weight(1f)
            ) {
                items(bios) { bio ->
                    CharacterCard(bio = bio)
                }
            }
        }
    }
}

@Composable
fun CharacterCard(bio: CharacterBio) {
    Card(
        colors = CardDefaults.cardColors(containerColor = Color(0xFF1E3122)),
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, Color(0x33FFFFFF), RoundedCornerShape(16.dp)),
        shape = RoundedCornerShape(16.dp)
    ) {
        Row(
            modifier = Modifier.padding(14.dp),
            verticalAlignment = Alignment.Top
        ) {
            Box(
                modifier = Modifier
                    .size(50.dp)
                    .background(Color(0xFFFF9800), CircleShape),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = bio.icon,
                    contentDescription = bio.name,
                    tint = Color.White,
                    modifier = Modifier.size(28.dp)
                )
            }

            Spacer(modifier = Modifier.width(16.dp))

            Column {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = bio.name,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                    Text(
                        text = bio.age,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = Color(0xFFA5D6A7)
                    )
                }

                Text(
                    text = bio.role,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFFFFB74D),
                    modifier = Modifier.padding(vertical = 2.dp)
                )

                Text(
                    text = bio.description,
                    fontSize = 12.sp,
                    lineHeight = 16.sp,
                    color = Color(0xFFE8F5E9)
                )

                Spacer(modifier = Modifier.height(8.dp))

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(Color(0xFF142217), RoundedCornerShape(6.dp))
                        .padding(6.dp)
                ) {
                    Text(
                        text = "📅 Schedule: " + bio.scheduleSummary,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFF81C784)
                    )
                }
            }
        }
    }
}
